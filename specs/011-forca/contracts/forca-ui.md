# Contrato: telas do Jogo da Forca

Cliente em `public/games/forca/` (`client.js`, `model.js`, `style.css`, `icon.svg`), montado pela
central (`mount(root, api)`, [game-plugin.md](../../001-central-jogos-bingo/contracts/game-plugin.md)).
Continuam valendo [layout.md](../../005-navegacao-etapas/contracts/layout.md) (005) e
[central-ui.md](../../006-polimento-central/contracts/central-ui.md) (006). Dados exibidos:
[forca-protocol.md](./forca-protocol.md).

## Cartão na central (FR-029)

| Campo | Valor |
| --- | --- |
| Nome | Jogo da Forca |
| `playersLabel` | "Sozinho ou com a sala toda" |
| `shortDescription` | "Adivinhe a palavra letra por letra antes de completar a forca." (62 caracteres) |
| `color` | `sun` (vizinhos na grade: research, Decisão 9) |
| Arte | `public/games/forca/icon.svg`: trave da forca e três lacunas com uma letra, traço simples na paleta 004, sem boneco |

## Elementos (classes estáveis para o E2E)

| Elemento | Classe / atributo | Conteúdo |
| --- | --- | --- |
| Raiz | `.forca[data-phase][data-mode][data-role]` | `data-role`: `host`, `guesser`, `chooser`, `out`. |
| Status | `.forca-status` | Retrato: de quem é a vez ("Sua vez!" / "Vez de Ana"), "Rodada pausada: esperando alguém voltar", pontos (livre), motivo do teclado inativo (FR-022) ou resultado. |
| Dica | `.forca-hint` | "Categoria: Animais", a dica digitada ou "Palavra de `<nome>`". |
| Forca | `svg.forca-gallows` | Trave + 6 partes (`.part-1` … `.part-6`: cabeça, tronco, braço esq., braço dir., perna esq., perna dir.); as partes ≤ `errors` ficam visíveis. `aria-hidden="true"` (o contador já informa). |
| Contador | `.forca-errors` | "Erros: N de 6". |
| Palavra | `.forca-word[role="img"][aria-label]` | Grupos `.forca-chunk` (um por trecho entre espaços; não quebram por dentro, exceto depois de hífen) com `.forca-slot` (lacuna ou letra) e `.forca-sep`. |
| Teclado | `.forca-keys` (grupo rotulado "Teclado de letras") | 26 `button.forca-key[data-letter]`, A–Z. Usada certa: `.hit` + ícone `check`; errada: `.miss` + ícone `close` + letra riscada; ambas `disabled` e `aria-label` "A, certa"/"E, errada". Cores em "Cores e tema". |
| Chutar | `button.forca-guess-word` | Dentro da grade do teclado, ocupando as colunas livres da última linha (4 em retrato, 2 em paisagem baixa), para não somar uma linha. Abre `modal` com campo `#forca-guess` e confirmar. |
| Anúncio | `.forca-live[aria-live="polite"]` | Texto de cada palpite e do resultado (FR-026). |
| Pontos | `.forca-points` | Modo livre: lista `nome — N pts`, ordem decrescente. |
| Placar | `.forca-scoreboard` | Placar da sessão (vitórias). Jogador: recolhido em `details`; host: sempre visível. |
| Escolher palavra | `form.forca-choose` | Só quem escolhe, em `choosing`: `#forca-word` (palavra, `autocapitalize="characters"`, `maxlength=24`, `autocomplete="off"`), botão `button.forca-word-toggle` "Mostrar"/"Ocultar" que alterna `#forca-word` entre `type="password"` e `type="text"` (**oculto por padrão quando o cliente está dentro de `.host-play-pane`**, visível por padrão nos outros aparelhos), `#forca-hint` (dica, `maxlength=30`), botão "Confirmar palavra"; erro do host em `.field-error`. Demais veem "`<nome>` está escolhendo a palavra" com o mascote `esperando`. |
| Palavra de quem escolheu | `.forca-secret` | Só para quem escolheu, em `playing`: escondida por padrão ("Sua palavra: ••••"); `button.forca-secret-toggle` "Mostrar minha palavra" revela "Sua palavra: PÉ-DE-MOLEQUE" por 5 s e esconde de novo (tela compartilhada; research, Decisão 7). |
| Resultado | `.forca-result` | Vitória ("Ana venceu!", "Vitória de Ana e Beto"), derrota ("A forca ficou completa"), sem quem adivinhar, cancelada; a palavra completa. Para quem venceu: `img.mascot.forca-win-mascot.pose-comemorando` (`mascot(cls, 'comemorando')`). |
| Como jogar | `button.forca-howto` | `modal` com `view.howTo` (FR-024). |

## Host (painel e "telão", FR-023)

- Em `setup` e `over`: cartão `.forca-options` com três seletores da marca (`pickerField` de
  `/js/picker.js`): **Modo** (Turnos — padrão / Livre, com descrição), **Palavra** (Do banco —
  padrão / De um jogador; desabilitada com a dica `playerWordHint` quando `canUsePlayerWord` é
  falso), **Categoria** (Qualquer categoria — padrão / cada categoria; escondida com fonte jogador).
  Botão principal "Começar rodada" (`setup`) ou "Próxima rodada" (`over`).
- Em `choosing`: "`<nome>` está escolhendo a palavra", botões "Passar a vez de escolher" e "Usar
  palavra do banco"; sem ninguém disponível, "Usar palavra do banco" vira o botão principal.
- Em `playing`: palavra grande (`font-size: clamp(…)`), forca, contador, letras usadas (certas e
  erradas em duas linhas), vez (com a ordem) ou pontos, placar da sessão; botão `button.forca-skip`
  "Pular a vez" (modo turnos, com `turn` definido; `confirmDialog`) e botão "Cancelar rodada" (com
  `confirmDialog`, `danger`).
- O painel do host **nunca** mostra a palavra antes do fim (visão pública), mesmo jogando junto. Se
  o host, em "Jogar também", for quem escolhe, a palavra existe só na área de jogo
  (`.host-play-pane`), oculta ao digitar e escondida até ele tocar "Mostrar minha palavra".
- Nada de `<select>`, `confirm()`, `alert()` ou `prompt()` nativos.

## Jogador

- Teclado ativo só quando `me.canGuess`; caso contrário, inativo com o motivo em `.forca-status`:
  `not-your-turn` → "Vez de `<nome>`"; `locked` → "Aguarde N s" (contagem local a partir de
  `me.lockMs`); `out` → "Você saiu desta rodada; acompanhe até o fim"; `chooser` → "Você escolheu a
  palavra; acompanhe os palpites"; `paused` → "Rodada pausada"; `not-started` → "Esperando o host
  começar a rodada".
- Palpite: o toque envia `guess`; a tecla fica "pendente" (inativa) até a resposta; recusa → `toast`
  com a mensagem do host e tremido curto (se permitido). Sem jogada otimista: a revelação vem do host.
- `haptic()` ao enviar palpite ou chute.

## Layout (FR-025, SC-007)

| Situação | Garantia |
| --- | --- |
| Retrato 320×568 e 360×640 | Sem rolagem horizontal; status, dica, forca, contador, palavra mais longa permitida (24 caracteres, trecho de 14) e as 26 teclas e "Chutar a palavra" visíveis sem rolar a página do jogador; teclas ≥ 44×44 px (grade de 6 colunas, 5 linhas ≈ 236 px; forca ≤ 96 px de altura ao lado de dica e contador). |
| Paisagem baixa (640×360; `orientation: landscape` e `max-height: 500px`) | Duas colunas: forca + palavra + status à esquerda; teclado (7 colunas) + "Chutar a palavra" à direita; tudo visível sem rolar; teclas ≥ 44 px. |
| Host (`.host-pane`) e "Jogar também" (`.host-play-pane`) | Alturas com `--topbar-h`, `--bottombar-h`, `--ingame-chrome-h`; sem `:has()` no essencial; sobreposições (comemoração) em `document.body`. |
| Quebra da palavra | Só nos espaços ou depois de um hífen; nunca dentro de um trecho. |

## Cores e tema (FR-027, SC-008)

- `style.css` e o SVG gerado usam só tokens (`--text`, `--muted`, `--card`, `--card-2`, `--line`,
  `--bg`, `--accent`, `--accent-ink`, `--highlight`, `--ok`, `--danger`, `--navy`, `--game-c` e, com
  a 007, os tokens de papel dela) e `currentColor`; nenhum valor de cor literal. Exceção: `icon.svg`
  (arte de marca).
- `--ok`, `--danger`, `--accent` e `--highlight` são **só preenchimento**: nunca cor de texto, marca
  ou traço sobre `--card`/`--bg` (no tema claro da 007 não têm contraste).
- Teclas usadas, sem a 007: `.hit` fundo `--ok`, `.miss` fundo `--danger`, letra e marca em `--navy`.
  Com a 007: fundo `--ok-bg`/`--danger-bg`, letra `--text`, marca `--ok-text`/`--danger-text`, borda
  `--line-strong` ([theme-tokens.md](../../007-tema-claro-escuro/contracts/theme-tokens.md)).
- Contraste: texto ≥ 4,5:1; traço da forca e lacunas ≥ 3:1 contra o fundo do cartão — no tema atual
  e, com a 007 entregue, nos dois temas.

## Animações (FR-028; regras da 008 quando existir)

| Movimento | Onde | Duração máx. |
| --- | --- | --- |
| Revelar | `.forca-slot.fresh` (só letras novas) | 250 ms |
| Desenhar parte | `.part-N.fresh` | 250 ms |
| Recusar (tremido) | `.forca-key.shake` | 200 ms |
| Comemorar | `.forca-win-mascot` | 400 ms de entrada |

- Todas só dentro de `@media (prefers-reduced-motion: no-preference)` e só com `transform`/`opacity`;
  durações por `var(--dur-…, <padrão>)` para adotar os tokens e a opção "Reduzir animações" da 008.
- **Com a 008 entregue, ela prevalece sobre esta tabela**: usar os movimentos nomeados de
  `/js/motion.js` previstos para a Forca (`revelar` nas letras, `recusar` na tecla recusada,
  `entrar` nas partes do desenho, `comemorar` para quem vence), com as durações e limites dela
  (ex.: `revelar` 300 ms), estado final aplicado antes do movimento e nada em fila
  ([motion-api.md](../../008-animacoes/contracts/motion-api.md)).
- Primeira pintura, reconexão, troca de jogo e volta do segundo plano não animam (nada de "replay").
- Ao perder: a forca só fica completa; nenhum movimento do boneco.
