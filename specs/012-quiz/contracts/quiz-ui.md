# Contrato: telas do Quiz

Cliente em `public/games/quiz/` (contrato de cliente de `game-plugin.md`; layout de
`specs/005-navegacao-etapas/contracts/layout.md`; poses, cores de bloco e vibração de
`specs/006-polimento-central/contracts/central-ui.md`). Todos os textos em pt-BR, montados com
`textContent` (helper `h`), nunca HTML.

## Painel do host (`host-panel.js`)

| Fase | Conteúdo | Ações (≥ 44 px) |
| --- | --- | --- |
| `setup` | Categorias como botões alternáveis com o número de inéditas ("Ciências · 48"); "Todas"; quantidade (5/10/15/20) e tempo (10/20/30 s) com `pickerField`; origem (Banco · Da festa · Misturar) como grupo de 3 botões; "Avanço automático" (caixa); "Perguntas da festa (N)"; aviso de inéditas insuficientes (banco e festa: "Restam N perguntas da festa inéditas", com "Jogar só com as inéditas" e "Liberar as já usadas"); placar da sessão, se houver | "Começar rodada"; "Como jogar"; "Perguntas da festa" |
| `intro` | "Pergunta 3 de 10 · Ciências" grande; contagem de 3 s | "Pular pergunta" |
| `open` / `paused` | Tempo em número grande + barra; enunciado; alternativas A–D **sem marcar a certa**; "N de M responderam"; lista de nomes com estado (respondeu · ainda não · desconectado · entra na próxima), rolável; em `paused`, faixa "Pausado" | "Pausar"/"Continuar"; "Pular pergunta" (confirmação) |
| `reveal` | Alternativa certa com ícone ✓ e "Certa"; contagem por alternativa (barras com número); quem acertou | "Próxima" (adianta); "Pular pergunta" |
| `scores` | Placar: pelo menos os 5 primeiros visíveis, resto rolável; `+pontos` e destaque de quem subiu; contagem do avanço automático ou botão | "Próxima pergunta"; "Avanço automático" |
| `podium` | 1º, 2º e 3º com empates (mesma posição lado a lado), mascote `comemorando` junto ao 1º; placar completo abaixo; placar da sessão; "Ninguém pontuou nesta rodada" quando for o caso | "Nova rodada" (volta a `setup`); "Encerrar jogo" continua na barra da central |

- O painel **nunca** recebe a certa antes da revelação (é o que permite ao host jogar pelo
  "Jogar também" de forma justa, FR-031).
- Confirmações com `confirmDialog`: "Pular esta pergunta?" ("Ninguém ganha pontos com ela.").
- A tela serve sem TV: o tempo e "N de M responderam" ficam visíveis sem rolar a 320 px.

### Editor "Perguntas da festa" (`party-editor.js`, modal do `ui.js`)

- Lista na ordem salva: enunciado (até 2 linhas, inteiro ao abrir), "Usada nesta sessão" quando o id
  está em `usedPartyIds`; botões "Editar", "Apagar" (confirmação), "Subir" e "Descer" (reordenar sem
  arrastar; ≥ 44 px).
- Formulário: enunciado (`textarea`, `maxlength` 140, contador), 4 campos de alternativa (`maxlength`
  60; os 2 primeiros obrigatórios), escolha da certa por botões de opção ao lado de cada alternativa
  (alvo ≥ 44 px), "Salvar" e "Cancelar". Erros com as mensagens do data-model, junto do campo.
- "Nova pergunta" some ao chegar a 50 salvas ("Limite de 50 perguntas da festa neste aparelho.").

## Tela do jogador (`player-screen.js`)

| Fase | Conteúdo |
| --- | --- |
| `setup` | Mascote `esperando`, "O host está preparando o Quiz"; "Como jogar". |
| `intro` | "Pergunta 3 de 10" e categoria ou "Da festa", grande. |
| `open` | Cabeçalho (nº da pergunta, categoria, tempo em número + barra); enunciado; 4 (ou 2–3) botões de alternativa com letra A–D e cor de bloco do tema. Ao tocar: vibração curta, botão marcado "Sua resposta", demais desativados, "Resposta enviada" e mascote `esperando`. Autor: "Você escreveu esta pergunta" no lugar das alternativas. Entrou no meio: "Você entra na próxima pergunta". |
| `paused` | Alternativas bloqueadas, faixa "Pausado pelo host", tempo parado. |
| `reveal` | Certa com ✓ e "Certa"; a própria, se errada, com ✗ e "Sua resposta"; texto do resultado ("Acertou! +840", "Não foi desta vez", "Sem resposta", "Pergunta anulada"). |
| `scores` | "+840 nesta pergunta", total e "Você está em 4º de 12"; mascote `esperando`. |
| `podium` | 1º lugar: mascote `comemorando` e "Você venceu!" (ou "Vitória dividida!"); demais: colocação ("Você ficou em 5º de 12") com mascote `padrao`; os três primeiros listados. |

## Garantias de layout, tema e movimento

- **320×568 retrato**: enunciado de 140 caracteres + 4 alternativas de 60 inteiros, sem rolagem
  horizontal nem vertical na fase `open`, cada alternativa com altura ≥ 44 px (SC-007). Tamanho da
  letra em degraus pelo comprimento do texto, mínimo 17 px no enunciado e 15 px nas alternativas;
  `overflow-wrap: anywhere`; nada de reticências.
- **Paisagem baixa** (`@media (orientation: landscape) and (max-height: 500px)`): enunciado em cima,
  alternativas em grade 2×2, tempo visível, sem rolar.
- **Painel do host em paisagem baixa** (celular do host deitado na mesa): tempo, "N de M
  responderam" e "Pausar"/"Pular pergunta" visíveis sem rolar; enunciado e lista de nomes roláveis
  abaixo ou ao lado.
- **Tablet / painel largo**: pergunta e lista de quem respondeu lado a lado a partir de 720 px.
- Alturas com `--topbar-h`, `--bottombar-h` e `var(--ingame-chrome-h, 90px)`; sem `:has()` no
  essencial (classes postas pelo `client.js`); sobreposições do pódio em `document.body`.
- **Cores**: só variáveis do tema; alternativas A/B/C/D com `--tint-orange`, `--tint-sun`,
  `--tint-mint`, `--tint-cream` (e as versões `-soft` no fundo), texto `--text` com contraste
  ≥ 4,5:1; certa com borda e ícone `--ok` + ✓ + "Certa"; errada com borda e ícone `--danger` + ✗ +
  "Sua resposta"; os rótulos "Certa"/"Sua resposta" em `--text` (nunca `--ok`/`--danger` como cor de
  texto sobre `--bg`/`--card`, que no tema claro fica abaixo de 4,5:1). Se a spec 007 já estiver
  entregue, os nomes de cor do tema documentados no contrato de plugin substituem estes
  (`--ok-text`/`--danger-text` para texto, `--tint-edge` como borda dos blocos coloridos no claro).
- **Tolerância de rede**: o tempo do cliente chega a 0 em `durationMs`; nos 0,5 s seguintes as
  alternativas continuam tocáveis até a visão de `reveal` chegar (o host decide se ainda vale).
- **Movimento** (FR-034, spec 008 quando existir): só `transform`/`opacity`, ≤ 300 ms na interface,
  dentro de `prefers-reduced-motion: no-preference`; barra de tempo contínua, revelação (certa cresce
  levemente), subida no placar e entrada do pódio disparadas pelos eventos `open`, `reveal` e
  `podium`. Com movimento reduzido: barra por degraus de 1 s sem transição, troca direta de estados,
  número dos segundos sempre visível. Nenhuma animação atrasa o toque numa alternativa.
  **Com a 008** (nomes de [008 › motion-api](../../008-animacoes/contracts/motion-api.md), linha do
  Quiz): barra com `contarTempo(bar, {endsAt, total})`; alternativa tocada com `selecionar`; correta
  com `revelar` (erradas com `entrar(el, {from: 'dim'})`); subida no placar com `animateList`;
  `destacar` na linha de quem pontuou; pódio com `entrar(pop)` em sequência (`stagger`) e
  `comemorar({mascotEl})` no mascote do pódio. Sem a 008: CSS equivalente dentro de
  `prefers-reduced-motion: no-preference`.
- **Acessibilidade**: alternativas são `button` com nome acessível "A: texto"; o tempo tem
  `aria-live="off"` e um aviso `polite` só aos 5 s finais; resultado da revelação em região `polite`.
