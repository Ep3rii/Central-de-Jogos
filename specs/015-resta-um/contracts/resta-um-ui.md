# Contrato de interface: Resta Um

Cliente em `public/games/resta-um/client.js` (+ `style.css`, `icon.svg`), montado pela central
(`mount(root, api)`, contrato `game-plugin.md`) dentro da interface comum de quebra-cabeças
`public/js/puzzle-ui.js`. Segue o contrato de layout da 005
(`specs/005-navegacao-etapas/contracts/layout.md`), os metadados e o mascote da 006
(`specs/006-polimento-central/contracts/central-ui.md`), o seletor (`pickerField`) e as
confirmações (`confirmDialog`) da marca.

## `puzzle-ui.js` (comum aos quebra-cabeças)

`createPuzzleUI(root, api, { createBoard, texts })` desenha tudo menos o tabuleiro:

| Área | Jogador (participante / livre) | Espectador | Host |
| --- | --- | --- | --- |
| Barra de status | Peças restantes, meu tempo, tempo que falta (corrida) | "Acompanhando a corrida" + tempo que falta | Modo, tempo que falta, nº de participantes |
| Contagem | "3, 2, 1" grande sobre o tabuleiro | "3, 2, 1" sobre o ranking | "3, 2, 1" sobre o ranking |
| Ranking ao vivo | — (US2 › cenário 4) | Lista com posição, nome, peças, tempo, situação | Idem, com avisos "X saiu da sala" |
| Progresso livre | Meus tabuleiros terminados e "perfeito ×N" | — | Lista por jogador: peças atuais, terminados, "perfeito ×N", conexão; sem posições |
| Classificação final | Mesma lista para todos, com a minha linha destacada | Idem | Idem |
| Placar de corridas | Botão "Placar" (modal) | Idem | Idem |
| "Como jogar" | Botão (modal com `howTo`) | Idem | Idem |
| Controles do host | — | — | Modo (Corrida/Livre), tempo-limite, "Nova corrida", "Encerrar corrida" (com `confirmDialog`) |

- Relógio: conta localmente com `serverNow − Date.now()` como deslocamento, a partir de
  `startedAt`/`endsAt`; formato `m:ss`; atualizado no máximo a cada 250 ms e parado em segundo plano.
- Situação no ranking com texto e ícone, não só cor: "jogando", "concluiu", "perfeito", "sem
  conexão", "não concluiu".
- Mascote (`mascot(cls, pose)`): `esperando` para o espectador até a próxima corrida; `comemorando`
  para o dono de um perfeito e para quem ficou em 1º (incluindo empate).
- Troca de modo pelo host com tabuleiros em andamento: `confirmDialog('Trocar para corrida?',
  'Os tabuleiros em andamento serão descartados.', { confirmLabel: 'Trocar', danger: true })`.
- Todos os botões fora do tabuleiro ≥ 44 px.

## Tabuleiro (`client.js`)

- Grade CSS 7×7 com `aspect-ratio: 1`, largura `min(100%, altura disponível)`; as 16 posições fora
  da cruz não são tocáveis nem anunciadas.
- Cada casa válida é um `<button>` que ocupa a célula inteira (sem espaço morto), com `aria-label`
  ("Linha 3, coluna 4: peça" / "vazia" / "destino possível").
- **Dois toques** (FR-025): tocar uma peça com pulo a seleciona (contorno grosso + leve aumento) e
  marca os destinos (ponto central + borda tracejada); tocar um destino marcado envia `move`; tocar
  outra peça troca a seleção; tocar fora ou na mesma peça cancela. Peça sem pulo: aviso curto "Essa
  peça não tem pulo" e nada selecionado. Toque numa casa vazia não marcada: nada acontece.
- Durante o envio, novas jogadas esperam a resposta; em erro, `toast` com a mensagem do host e o
  tabuleiro volta à visão atual.
- Abaixo (retrato) ou ao lado (paisagem baixa) do tabuleiro: contador "N peças", **Desfazer**
  (desativado sem jogadas) e **Encerrar** (`confirmDialog('Encerrar o tabuleiro?', 'O resultado
  vale como está.', { confirmLabel: 'Encerrar' })`). No livre, depois de encerrar: **Novo desafio**.
  Na corrida, com pulo ainda possível (`status: 'playing'`), o mesmo botão se chama **Desistir** e
  confirma com `confirmDialog('Desistir da corrida?', 'Você ainda tem pulos. O resultado vai
  valer como "não concluiu".', { confirmLabel: 'Desistir', danger: true })`; em `'stuck'` volta a
  ser **Encerrar** (concluído) (FR-007, FR-013).
- **Sem movimentos** (`status: 'stuck'`): faixa "Sem movimentos" com Desfazer e Encerrar em
  destaque.
- **Resultado**: peças restantes, tempo, frase de avaliação (`rating`); perfeito com o mascote
  comemorando.

## Cores e forma (FR-027, SC-007)

| Elemento | Forma (distinção sem cor) | Papel de cor (token) |
| --- | --- | --- |
| Fundo do tabuleiro | — | cartão (`--card` / token de superfície da 007) |
| Peça | disco cheio | texto principal (`--text`) ou "cor de peça" da 007 |
| Casa vazia | anel | linha (`--line`), contraste ≥ 3:1 com o fundo |
| Peça selecionada | contorno grosso + escala | ação (`--accent`) |
| Destino possível | ponto central + borda tracejada | destaque sol (`--highlight`) |
| Perfeito / resultado | ícone + texto | sucesso (`--ok`) |

Nenhuma cor literal em `style.css`; o E2E confere contraste nos temas disponíveis.

## Movimento (FR-028)

| Momento | Com a spec 008 | Sem a 008 (regra da 006) | Reduzir movimento |
| --- | --- | --- | --- |
| Selecionar peça | "selecionar" | escala ≈ 120 ms | contorno direto |
| Pulo aceito | "deslocar peça" (≤ 600 ms) | `transform` ≈ 200 ms | troca direta |
| Peça pulada sai | "capturar" | `opacity`/`scale` ≈ 200 ms | some direto |
| Pulo recusado | "recusar" (tremido) | tremido ≈ 200 ms | só o aviso |
| Contagem 3-2-1 | "contar tempo" | escala/opacidade por número | números trocam direto |
| Perfeito / 1º lugar | "comemorar" (≤ 3 s, toque encerra) | mascote comemorando com entrada curta | mascote parado |

Animações só em `transform`/`opacity`, nunca bloqueiam toques, terminam no estado atual quando chega
nova visão e não repetem o passado ao reconectar. Sem a 008, ficam dentro de
`@media (prefers-reduced-motion: no-preference)`.

## Vibração (FR-029)

`api.vibrate(15)` em cada pulo aceito (evento `jumped`); sem suporte, nada acontece.

## Layout (FR-025, FR-026, SC-005)

- Retrato: status em cima, tabuleiro, ações embaixo; sem rolagem horizontal de 320 px a tablet.
- `@media (orientation: landscape) and (max-height: 500px)`: tabuleiro à esquerda com altura
  limitada pela área visível; coluna à direita com contador, tempo, Desfazer e Encerrar, tudo sem
  rolar.
- Na paisagem baixa (ex.: 568×320), as casas podem ficar bem menores que 44 px (cerca de 25–30 px);
  vale a mesma mitigação do retrato a 320 px (casa inteira como alvo, dois toques, toque errado só
  cancela ou troca a seleção) e os botões da coluna continuam ≥ 44 px (plano › Complexity
  Tracking).
- Alturas por `--topbar-h`, `--bottombar-h` e `var(--ingame-chrome-h, 90px)`; funciona dentro de
  `.host-pane` e `.host-play-pane` ("Jogar também"); sobreposições (contagem, comemoração) em
  `document.body`.
- Sem `:has()` no layout essencial: classes postas pelo cliente (ex.: `has-board`).

## Catálogo (FR-031)

`name: 'Resta Um'`, `icon.svg` próprio (cruz de peças com uma peça destacada no centro, cores por
`currentColor`/tokens onde a arte permitir), `playersLabel: 'Cada um no seu celular, em corrida ou
no seu ritmo'`, `shortDescription: 'Pule as peças e deixe só uma, no centro do tabuleiro.'`, `color:
'orange'` (vizinhos Damas `cream` e Batalha Naval `sun` antes, Sudoku `mint` depois; research,
Decisão 16 (tabela de cores do catálogo em `specs/ROADMAP-007-019.md`)).
