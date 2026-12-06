# Contrato: cliente do Xadrez (`public/games/xadrez/`)

Cliente do contrato de plugin ([game-plugin](../../001-central-jogos-bingo/contracts/game-plugin.md)):
`mount(root, api)` devolve `createMatchUI(root, api, {createBoard, texts})`. A interface comum
(`match-ui.js`) cuida de mesas, modos, vez, placar, fila, espectar, revanche, desistir, reivindicar
ausência, "Como jogar", computador, demonstração, relógios e proposta de empate
([base-extensions.md](./base-extensions.md)); o Xadrez desenha só o tabuleiro e os controles dele.

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `client.js` | `mount`; `createBoard()` → `{el, update(table, opts), destroy()}`; `texts.outcome` (usa `outcomeLabel` de `xadrez.js`). |
| `selection.js` | Funções puras (sem DOM): `orientation(mySeat)`, `squaresInViewOrder(orient)`, `reduce(selState, ação, board)` da máquina de seleção (data-model › Estado do cliente), `needsConfirm(cellPx)`, `isPromotion(board, from, to)`, `moveFrom(selState)`. |
| `pieces.js` | `pieceSvg(type, color)` → `<svg>` com caminhos do projeto e classes `pc-w`/`pc-b` (sem cor no desenho). |
| `style.css` | Só `var(--token)` do tema (sem valores de reserva fixos); tamanho do tabuleiro; paisagem baixa; animação local só sob `prefers-reduced-motion: no-preference` e fora de `[data-motion="reduce"]`. |
| `icon.svg` | Arte do cartão da central (cavalo do `pieces.js` sobre casas alternadas). |

## Estrutura do DOM

```text
div.xz-wrap
├── div.xz-side.xz-top            # assento de cima: nome, relógio (da base), capturadas
├── div.xz-board[role=group][aria-label="Tabuleiro de xadrez, você joga de brancas"]
│   └── 64 × button.xz-sq          # data-sq="e4"; classes: light|dark, sel, target, capture,
│       └── svg.piece              #   last, check, blocked; aria-label = squareLabel(...)
├── div.xz-side.xz-bottom          # assento de baixo (eu, ou brancas para quem só olha)
├── div.xz-actions                 # Confirmar / Cancelar (prévia) | 4 botões de promoção |
│                                  #   "Reivindicar empate (repetição)" / "(50 lances)" — todos ≥ 44 px
├── p.xz-count                     # "Faltam 7 lances para a regra dos 50 lances." (quando 1–10)
├── details.xz-moves > summary "Lances (N)" + ol de pares numerados
└── div.sr-only[aria-live=polite]  # moveAnnouncement / resultado
```

## Comportamento

- **Orientação**: `mySeat === 1` → pretas embaixo (h1 em cima à esquerda); demais (brancas,
  espectadores, host, demonstração) → brancas embaixo. Coordenadas discretas na borda de quem olha.
- **Interativo** só quando `opts.canMove` e a visão traz `legal`. Toque numa peça sem destinos → aviso
  "Esta peça não tem lance agora."; toque num destino de `blocked` → aviso com a mensagem do motivo
  (rei em xeque / lance deixa o rei em xeque), sem enviar; rei tocado com roque indisponível por xeque
  ou casa atacada → "Não é possível rocar agora.".
- **Promoção**: ao escolher um destino de promoção, a barra de ações mostra Dama, Torre, Bispo e Cavalo
  (desenho + nome, ≥ 44 px), sem cobrir relógios; "Cancelar" volta à seleção.
- **Prévia** (`needsConfirm`): peça desenhada no destino, capturada marcada, origem esmaecida; barra
  "Confirmar" (principal) / "Cancelar". Sem prévia quando a casa mede ≥ 44 px.
- **Envio**: `opts.play({from, to, promo?})`; enquanto pendente, controles desabilitados e "Enviando…";
  recusa → volta para `selected(from)` com a mensagem da base. Sem lance otimista no tabuleiro.
- **Reivindicar**: botões só quando `claims.repeticao`/`claims.cinquenta` são `true`; enviam
  `opts.play({claim})`, com confirmação curta ("Reivindicar empate por repetição?").
- **Visão nova** (lance do adversário, reconexão, troca de mesa): descarta seleção, prévia e promoção;
  repinta tudo; anima só o lance novo se o tabuleiro já estava na tela com a mesma mesa (`fresh`, como
  no Jogo da Velha).
- **Espectadores e host**: mesmo tabuleiro, não interativo; não veem a seleção de ninguém. Na lista de
  mesas do host (cartões pequenos), o tabuleiro é miniatura não tocável (pode ter casas < 44 px).
- **Contra o computador**: sem proposta de empate; vez do computador mostra "Computador (difícil)
  pensando…" (base) e o tabuleiro fica não interativo.

## Layout (FR-032, SC-009)

| Tela | Regra |
| --- | --- |
| Retrato ≤ ~400 px | Tabuleiro com a largura da tela menos áreas seguras (vaza do cartão); ~312 px em 320 px (casa ~39 px → prévia + Confirmar). Lados acima e abaixo; ações e lista abaixo. Sem rolagem horizontal. |
| Retrato maior / tablet | Tabuleiro até 560 px; casa ≥ 44 px → envio direto. |
| Paisagem baixa (faixa LS da 005) | Lado = altura útil; tabuleiro à esquerda; lados, relógios, ações e lista à direita, roláveis na vertical se preciso; vez e tabuleiro sempre visíveis juntos. |

## Cores e destaques (FR-033, SC-010)

Só tokens da 007 (research, Decisão 16; nomes de
[theme-tokens.md](../../007-tema-claro-escuro/contracts/theme-tokens.md), sem token global novo):
casas claras `--board-cell` e escuras `--board-cell-alt`, moldura `--board`; peças `--piece-light`
com contorno `--piece-light-edge` e `--piece-dark` com contorno `--piece-dark-edge`; seleção
`--highlight-text` (moldura grossa); destino `--accent-text` (ponto em casa vazia, anel em captura);
último lance `--highlight-soft` (fundo) + `--highlight-text` (moldura nas duas casas); xeque
`--danger-text` (anel grosso + ícone). Apelidos locais `--xz-*` no `.xz-board` são permitidos se só
apontarem para esses tokens (mesma regra de `--q-*` da 009 e `--damas-*` da 013).
Nenhum destaque depende só de cor. Pares medidos: peça × casa (4 pares) e peça × peça ≥ 3:1; textos
≥ 4,5:1; nos dois temas quando a 007 existir.

## Movimento (FR-034, SC-011)

Lance novo: "deslocar peça" (008) ou FLIP local de 180 ms; captura: "capturar" (008) ou `opacity` de
120 ms; roque: rei e torre juntos; xeque: "destacar" (008) ou pulso 2 × 300 ms; relógio do lado da vez: "contar-tempo"
(`contarTempo`, 008) numa barra fina sob os dígitos (os dígitos continuam a referência; reduzido:
degraus de 1 s), ou só os dígitos sem a 008. Nada anima na primeira
pintura, na reconexão, na troca de mesa ou com "reduzir movimento"/"Reduzir animações"; nesse caso o
estado aparece direto e os destaques ficam estáticos. Nenhuma animação atrasa a próxima ação.

## Acessibilidade (FR-035)

- Casa: `<button>` com `aria-label` de `squareLabel` + estado (", destino possível", ", último lance",
  ", em xeque", ", selecionada"); ordem de foco igual à visual.
- Anúncios (`aria-live="polite"`): lance aceito (`moveAnnouncement`), xeque, pedido de empate recebido,
  resultado com motivo.
- Botões de promoção, confirmar, cancelar e reivindicar com texto visível; relógios com `role="timer"`.
