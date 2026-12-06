# Contrato: cliente da Batalha Naval (`public/games/naval/`)

O cliente segue o contrato de cliente de jogo ([game-plugin.md](../../001-central-jogos-bingo/contracts/game-plugin.md))
pela interface comum de mesas:

```js
export function mount(root, api) {
  return createMatchUI(root, api, { createBoard, texts: { win: 'Afundou toda a frota.' } });
}
```

`createBoard()` devolve `{ el, update(table, opts), destroy() }`; `opts = { mySeat, canMove, play }`
como no Jogo da Velha. O tabuleiro recebe sempre a visão já filtrada pelo host
([naval-rules.md › Visão](./naval-rules.md#visão-tableboard)) e **nunca** decide resultado.

## Papéis

| Papel | Como o tabuleiro sabe | O que mostra |
| --- | --- | --- |
| Jogador | `opts.mySeat` é número | Posicionamento (própria grade) e batalha (Minha frota / Alvo). |
| Espectador | `opts.mySeat === null`, mesa `pvp`/`cpu` | Os dois mares públicos ("Mar de Ana", "Mar de Bia"), navios restantes, vez. |
| Tela do host | idem, cartão do host | Igual ao espectador; na demonstração, as duas frotas (`fleets`). |

## Posicionamento (jogador, `board.phase === 'placement'`)

Estrutura (de cima para baixo em retrato; grade à esquerda e controles à direita em paisagem baixa):

1. Situação: "Posicione sua frota" + situação do adversário ("Bia está posicionando…" / "Bia já
   posicionou a frota.") — só a partir de `board.ready`.
2. Lista dos navios: 5 botões ≥ 44 px com nome, tamanho (quadradinhos) e estado (a posicionar /
   na grade / selecionado, com `aria-pressed`).
3. Grade própria 10×10 com rótulos A–J e 1–10.
4. Barra da prévia (visível com prévia): Girar, ← ↑ → ↓, Confirmar, Cancelar (ou Retirar, para navio
   já colocado). Todos ≥ 44 px. Seta inativa quando sairia da grade.
5. Motivo da prévia inválida, em texto ("Os navios não podem se encostar.").
6. Ações: Aleatório, Limpar, Pronto ("Faltam 2 navios" como dica quando inativo).
7. Depois de Pronto: grade travada, "Aguardando Bia…" e o botão "Editar frota" (até a batalha começar).

Comportamento (funções puras em `placement.js`, testadas sem DOM):

| Ação | Resultado |
| --- | --- |
| Tocar casa com navio escolhido | Prévia com a primeira casa ali, deslocada para caber na grade. |
| Tocar casa sem navio escolhido | Escolhe o maior navio ainda fora da grade e cria a prévia. |
| Tocar navio já colocado | Ele vira prévia (mover, girar, Retirar). |
| Girar | Pivô na primeira casa; se sair da grade, prévia inválida com "O navio sai da grade.". |
| Confirmar | Só com prévia válida (`canPlace` de `naval-fleet.js`). |
| Aleatório | `randomFleet(Math.random)`: frota completa nova a cada toque (< 0,5 s). |
| Limpar | Retira todos. |
| Pronto | `play({ type: 'ready', fleet })`; recusa do host mostra o aviso e mantém o rascunho. |
| Editar frota | `play({ type: 'unready' })`; o rascunho volta a partir de `board.mine`. |

Nada do rascunho é enviado antes de Pronto.

## Batalha (jogador, `board.phase === 'battle'`)

- **Telas estreitas (< 720 px)**: uma grade por vez e o seletor "Minha frota / Alvo" (dois botões
  ≥ 44 px, `aria-pressed`). Quando a vez do jogador chega, a tela vai para Alvo. Quando o adversário
  atira, a grade vista não muda; aparece o aviso ("O adversário acertou seu Cruzador em C5", "Água em
  B2", "Afundou seu Destróier!") num toast e na região `aria-live`.
- **Telas largas (≥ 720 px)**: Minha frota e Alvo lado a lado, sem seletor.
- **Alvo**: grade do adversário (`grids[outro]`, `sunk[outro]`); tocar uma casa `.` só marca (anel de
  mira); o botão "Disparar em C5" (≥ 44 px) envia `play({ type: 'shot', cell })` e fica inativo até a
  resposta (toque duplo não gera dois tiros do mesmo aparelho). Tocar outra casa troca a marca.
  Casas já atingidas não marcam. Fora da vez, marcar é permitido, Disparar fica inativo com "Aguarde
  sua vez".
- **Minha frota**: `board.mine` desenhado com os tiros recebidos (`grids[meu]`).
- **Navios restantes**: chips com os nomes de `remaining` de cada lado ("Restam: Porta-aviões,
  Cruzador…").
- **Aviso do tiro** (dos dois lados, a partir de `last`): "Água", "Acertou!", "Afundou o Cruzador!".

## Resultado

- Texto da interface comum com `texts.win` ("Você venceu! Afundou toda a frota.").
- Painel com, para cada jogador: Tiros, Acertos, Pontaria (`round(100 × acertos ÷ tiros)` %, "—" sem
  tiros), de `board.stats`.
- Com `board.fleets`, as duas grades mostram as frotas inteiras (casas não atingidas com o símbolo de
  navio) para jogadores, espectadores e tela do host. Sem `fleets` (`aborted`), nada é revelado.
- Vencedor: mascote "comemorando" (já feito pelo `match-ui.js`).

## Símbolos e cores

| Estado | Símbolo (além da cor) | Alias (mapeamento sem/com a 007 em research.md › Decisão 18) |
| --- | --- | --- |
| Mar / casa não atirada | casa lisa | `--naval-sea`, linhas `--naval-line` |
| Água | ponto pequeno central | `--naval-miss` (sem opacidade) |
| Acerto | ✕ grosso | `--naval-hit` |
| Afundado | casa cheia + ✕ + contorno contínuo do navio | `--naval-sunk` (preenchimento) e `--naval-hit` (✕ e contorno) |
| Navio próprio / revelado | segmentos arredondados ligados | `--naval-ship` |
| Casa marcada | anel grosso com mira | `--naval-aim` |
| Prévia válida / inválida | contorno contínuo / tracejado com ⚠ | `--naval-ok` / `--naval-hit` |

Regras: nenhuma cor fixa em `style.css` (teste automático); quando a 007 entrar, só os aliases mudam
de alvo, para os tokens de tabuleiro e as variantes `-text` da 007 (as cores de preenchimento
`--danger`/`--highlight`/`--ok` não atingem 3:1 sobre a casa clara); contraste ≥ 3:1 de água, acerto, afundado e navio contra o mar e ≥ 4,5:1 nos textos, nos dois
temas (E2E); distinguíveis em escala de cinza pelo símbolo.

## Tamanho e layout

- Grade = `min(largura disponível, altura disponível)`, 11 trilhas (rótulos + 10 casas), por CSS.
- 320×568 e 360×740 (retrato): grade inteira, sem rolagem horizontal; controles ≥ 44 px.
- Paisagem baixa (altura ≤ 500 px): grade pela altura; controles numa coluna ao lado; sem rolagem
  para ver a grade.
- ≥ 720 px de largura (tablet, paisagem larga): duas grades lado a lado.
- Girar o aparelho mantém a casa marcada, a prévia e a grade escolhida.

## Movimento e vibração

| Momento | Com a 008 ([motion-api.md](../../008-animacoes/contracts/motion-api.md)) | Sem a 008 (CSS) | Limite |
| --- | --- | --- | --- |
| Água | `entrar(pop)` no ponto novo | ponto entra com escala/opacidade | ≤ 220 ms |
| Acerto | `entrar(pop)` no ✕ novo | ✕ entra com escala/opacidade | ≤ 220 ms |
| Afundou | `destacar` nas casas do navio, em sequência | pulso de escala por casa, em sequência | 240 ms por casa, ≤ 600 ms no total |
| Tiro recusado | `recusar` na casa marcada | tremido curto da casa marcada | ≤ 300 ms |
| Pronto | `selecionar` | marca entra | ≤ 160 ms |
| Frotas reveladas no fim | `revelar` na grade, só quando a visão passa a ter `fleets` | opacidade dos navios revelados | ≤ 300 ms |
| Vitória | comemoração da base (`comemorar({ mascotEl })`) | mascote do `match-ui.js` | regra da base |

- `capturar` **não** é usado: ele tira o elemento do DOM, e as casas do navio afundado continuam na
  grade.
- Tudo só em `transform`/`opacity`, só com `prefers-reduced-motion: no-preference` (e com o "Reduzir
  animações" da 008, quando existir). Com movimento reduzido, o estado final aparece direto.
- Anima só casas que mudaram entre duas visões seguidas da mesma mesa e partida com a página visível;
  reconexão, troca de mesa e volta do segundo plano não repetem nada. Animação nunca atrasa a visão.
- Vibração `haptic()` da 006 (`/js/platform.js`): 15 ms ao disparar; 30 ms quando um navio do
  jogador é atingido; sem suporte, nada acontece.

## Leitor de tela

- Casa = `<button>` com `aria-label`: Alvo "C5, ainda não atirado" / "C5, água" / "C5, acerto" /
  "C5, Cruzador afundado"; Minha frota "C5, seu Cruzador" / "C5, seu Cruzador, atingido" / "C5, tiro
  na água" / "C5, água".
- Grade em `role="group"` com rótulo ("Minha frota", "Alvo: mar de Bia", "Mar de Ana").
- Região `aria-live="polite"`: resultados de tiros, situação do adversário no posicionamento, início
  da batalha e quem começa ("A batalha começou. Ana começa.").
