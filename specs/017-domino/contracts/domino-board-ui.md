# Contrato: tela do Dominó (cliente do tabuleiro)

Arquivos: `public/games/domino/client.js`, `public/games/domino/layout.js` (cálculo puro, sem
importações), `public/games/domino/style.css`, `public/games/domino/icon.svg`. O cliente monta a
interface comum com `createMatchUI(root, api, { createBoard, texts })` (`public/js/match-ui.js`) e
desenha só a mesa. Visão consumida: `table.board` ([data-model.md › Visão](../data-model.md)) e os
campos de mesa da [extensão](./match-multiseat.md).

## `mount(root, api)`

```js
return createMatchUI(root, api, {
  createBoard,
  texts: {
    modes: {
      host: { label: 'Uma mesa', description: 'Você escolhe de 2 a 4 jogadores; os outros assistem.' },
      tables: { label: 'Mesas simultâneas', description: 'A central forma mesas de 2 a 4 e todas jogam ao mesmo tempo.' },
    },
    rematch: 'Jogar de novo',
    resign: 'Sair da partida',
    resignConfirm: 'Você passa a ser pulado até o fim e a partida conta como derrota.',
    ready: 'Próxima rodada',
    win: (outcome) => /* "Venceu 6 rodadas." | "Chegou a 104 pontos." */ '',
  },
});
```

## Estrutura da mesa (`createBoard() → { el, update(table, opts), destroy }`)

```text
.domino                                  (grid; retrato: coluna; paisagem baixa: 2 colunas)
├── .domino-status                       vez ("Sua vez" / "Vez de Ana"), placar da partida
│                                        (6 rodadas: "Ana 2 · Bruno 1"; 100 pontos: "Ana 46 · Bruno 30"),
│                                        rodada N, monte ("Monte: 7") — role="status"
├── .domino-seats                        um chip por assento: nome, marca da dupla (● Laranja / ◆ Amarela),
│                                        nº de peças, "desconectado (4:12)" ou "pulado"
├── .domino-line  (role="img", aria-label = resumo)   serpentina; não tocável
├── .domino-ends                         dois selos ≥ 44 px: "Ponta 3" · "Ponta 5" (sempre visíveis)
├── .domino-hand  (role="group", "Sua mão")           botões de peça (só para jogadores)
├── .domino-actions                      [Comprar] (2–3 jogadores) · [Encostar no 3] [Encostar no 5]
├── .domino-reveal                       fim de rodada: mãos, valores, totais, pontos ganhos
└── .domino-live  (aria-live="polite")   anúncios
```

## Regras de tela

| Item | Regra |
| --- | --- |
| Peça da mão | `button.domino-tile` em pé, ≥ 44 × 76 px, `aria-label` = `tileLabel` + ", encaixa" quando jogável; desabilitada fora da vez. Peças que encaixam: classe `fits` (borda de destaque + marca ▲), nunca só cor. |
| Toque numa peça | Uma forma de encaixe → envia `play` na hora (otimista: some da mão; volta se o host recusar). Duas → mostra os botões "Encostar no X" / "Encostar no Y" (≥ 44 px) e espera; tocar de novo na peça ou em outra cancela. |
| Comprar | Visível só com `board.pile !== null`; ativo com `mine.canBuy`; um toque = uma compra; desabilitado até a resposta (toque duplo vale uma vez). |
| Abertura obrigatória | Texto no status ("Comece com o 6\|6") e só a peça obrigatória ativa. |
| Linha | `lineLayout(count, doubles, width, height)` devolve fileiras e tamanho da peça; carroças atravessadas; tamanho mínimo 14 px de altura de meia-peça; nunca rolagem horizontal; recalcula em `resize`. |
| Pontas | Números grandes em `.domino-ends`, com o lado ("início"/"fim" da linha) por texto. |
| Fim de rodada | `.domino-reveal` com o motivo ("Ana bateu", "Jogo trancado", "Jogo trancado empatado"), cada mão com peças e valores ("6\|5 = 30"), total por mão e por dupla, peças contadas para o vencedor, pontos ganhos e placar acumulado; botão "Próxima rodada (12 s)" da base. |
| Fim de partida | Resultado do `match-ui` (`outcomeText` com `winners`); mascote "comemorando" para os vencedores (feature 006). |
| Host / espectador | Mesma mesa sem `.domino-hand` e sem ações; cartões das mesas no painel do host com a linha em miniatura e os contadores. |
| Leitores de tela | Novos `log` (por `seq`) anunciados com `describe`; "Sua vez" anunciado uma vez por vez; compras dos outros anunciadas sem a peça; a própria compra anunciada com a peça. |

## Tamanhos (SC-006)

| Tela | Esperado |
| --- | --- |
| 320×640, 360×740 | Status, chips, linha (até 28 peças), pontas, mão de 7 (2 fileiras) e botões sem rolagem horizontal; mão de 21 rola só na própria área. |
| 740×360, 640×360, 568×320 | Linha à esquerda; pontas, mão e botões à direita; vez e pontas sempre visíveis. |
| ≥ 800 px | Mesa centrada, peças da mão maiores (até 56 × 98 px). |

## Tema e movimento

- Só variáveis de cor do tema (research, Decisão 12); nada de `#rrggbb`, `rgb(`/`rgba(` ou `hsl(`
  no `style.css` nem no `client.js` do Dominó. Com a 007: mesa `--board`, face `--piece-light`,
  pontos e borda `--piece-light-edge`, divisória `--board-line`.
- Movimentos (com a 008: funções de `public/js/motion.js`; sem ela: locais com
  `prefers-reduced-motion: no-preference`): jogada própria = `deslocar` da mão à ponta; jogada dos
  outros = `entrar` na ponta; compra própria = `entrar` na mão + `revelar` a face (só para o dono);
  compra dos outros = `entrar` de uma peça de costas no contador de quem comprou e `destacar` no
  monte (sem face); fim de rodada = `revelar` as mãos; nova rodada = `entrar` da mão nova; vitória
  = `comemorar`. Com a 008, "Reduzir animações" do app (`data-motion="reduce"`) desliga tudo como o
  ajuste do aparelho. Nenhuma animação atrasa um toque nem mostra peça oculta. Primeira pintura,
  troca de mesa e reconexão não animam.
