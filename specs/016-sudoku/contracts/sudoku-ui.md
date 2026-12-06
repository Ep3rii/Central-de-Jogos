# Contrato: interface do Sudoku

Cliente em `public/games/sudoku/client.js` (contrato de cliente de
`specs/001-central-jogos-bingo/contracts/game-plugin.md`), montado dentro do `puzzle-ui.js` da
base de quebra-cabeças ([015](../../015-resta-um/plan.md)), que cuida de contagem, relógio, ranking,
painel do livre, classificação final, placar, "Como jogar", "Reconectando…" e controles do host. O
cliente do Sudoku desenha a grade, o teclado e as opções.

## Telas por papel e fase

| Papel | Fase | O que aparece |
| --- | --- | --- |
| Host (sem jogar) | corrida `preparing` | "Preparando desafio…" com o mascote "esperando"; após falha, "Tentar de novo". |
| Host | `countdown`/`racing` | Ranking ao vivo (posição, nome, progresso `preenchidas/a preencher` com barra, tempo, "sem conexão", colocação e tempo final de quem concluiu), tempo que falta, "Encerrar corrida" (com confirmação). Nunca mostra grades. |
| Host | `finished` | Classificação final ("não concluiu" com certas e erradas), placar, "Nova corrida" (nível, tempo-limite), "Trocar modo". |
| Host | livre | Painel por jogador: nível, progresso, tempo atual, "pausado", resolvidos, "sem conexão"; "Trocar modo". |
| Jogador | `preparing` | "Preparando desafio…" com o mascote "esperando". |
| Jogador | `countdown` | 3-2-1 grande; grade vazia no lugar (sem números dados). |
| Jogador | `racing`/livre | Linha de status (cronômetro, nível, tempo que falta na corrida, "Pausar" no livre, "Opções"), grade, teclado. Sem ranking ao vivo dos outros durante a corrida (regra da 015: a visão do participante traz o ranking vazio até `finished`). |
| Jogador | concluído | Tempo final (e "Você terminou em 2º lugar" na corrida), mascote "comemorando", vibração curta; na corrida, espera o fim vendo a própria grade. |
| Jogador | corrida `finished` | Classificação final e a própria grade com a solução revelada: casas vazias mostram o número da solução em estilo secundário; casas erradas marcadas (cor + "×"). |
| Jogador | livre pausado | Grade oculta (cartão "Pausado"), botão "Continuar". |

## Grade

- 9 × 9 botões em CSS grid, `aspect-ratio: 1`, largura `min(100%, altura disponível)`; a casa
  inteira é o alvo (sem `gap` tocável); linhas finas entre casas e grossas entre blocos desenhadas
  por borda.
- **Tocar uma casa só seleciona** (FR-006): destaca a casa (borda grossa), a linha, a coluna e o
  bloco (fundo suave) e as outras casas com o mesmo número (sublinhado + fundo); casa com número dado
  pode ser selecionada para realçar o número.
- Número dado: peso 800 + fundo próprio. Número do jogador: peso 500. Anotações: grade 3 × 3 de
  números pequenos em posição fixa (1 no canto superior esquerdo até 9 no inferior direito),
  escondidas quando a casa tem número.
- Conflitos (opção ligada): casas repetidas com cor de perigo + sublinhado ondulado + marca "!" no
  canto; nunca comparam com a solução.
- Selecionada no início: nenhuma; a primeira casa vazia recebe o foco do teclado.

## Teclado e botões

- **Retrato**: 2 linhas × 6 colunas — `1 2 3 4 5 Lápis` / `6 7 8 9 Apagar Desfazer`; cada tecla
  ≥ 44 × 44 px a 320 px (~49 × 48 px).
- **Paisagem baixa** (`@media (orientation: landscape) and (max-height: 500px)`): grade à esquerda;
  à direita, cronômetro, teclado 3 × 3 (1–9) e linha `Lápis Apagar Desfazer`, sem rolar.
- Número que já aparece 9 vezes: marca "completo" (traço + `aria-description` "completo"),
  continua tocável (FR-012).
- Tocar um número sem casa selecionada: aviso local "Escolha uma casa." (nada é enviado).
- Tocar um número com número dado selecionado: movimento "recusar" + aviso "Este número faz parte do
  desafio" (pode ser local, sem ida ao host).
- **Lápis**: alterna colocar/anotar; ligado = ícone preenchido + texto "Lápis ligado" (≥ 360 px) +
  `aria-pressed="true"`; o teclado mostra os números menores enquanto ligado (segunda pista).
- **Apagar**: `erase` na casa selecionada. **Desfazer**: `undo`, inativo (estilo neutro da 006)
  quando `canUndo` é falso.
- **Opções**: folha com dois interruptores, "Destacar números repetidos" e "Limpar anotações
  automaticamente", gravados em `juntaai.sudoku`.
- **Novo desafio** (livre): seletor de nível com `pickerField` (o padrão do host vem marcado);
  confirmação "Abandonar este desafio?" se a grade estiver em andamento.

Nenhum `<input>` de texto na tela do jogo (sem teclado do sistema), nenhum `<select>` puro, `confirm()`
ou `alert()` (contrato de plugin).

## Papéis de cor (tokens)

| Papel | Token hoje | Com a 007 |
| --- | --- | --- |
| Fundo da casa | `--card` | cartão |
| Fundo do número dado | `--card-2` | cartão secundário |
| Linha fina | `--line` | linha |
| Linha de bloco e números | `--text` | texto |
| Anotações, solução revelada | `--muted` | texto secundário |
| Casa selecionada (borda) | `--highlight` | destaque sol (só borda/fundo no claro) |
| Linha/coluna/bloco da seleção | `--tint-sun-soft` | destaque sol suave |
| Mesmo número | `--tint-orange-soft` | ação suave |
| Conflito, casa errada | `--danger` | perigo |
| Conclusão | `--ok` | sucesso |

Nenhuma cor literal no `style.css`; variáveis locais (ex.: `--sdk-given-bg`) só apontam para tokens.
Texto dos números ≥ 4,5:1 contra o fundo da casa em todos os estados, nos temas disponíveis
(SC-010); todos os estados distinguíveis em escala de cinza (FR-031).

## Movimento

Mapa de momentos em [research.md](../research.md), Decisão 14. Regras: só `transform`/`opacity`;
nenhum movimento muda o tamanho das casas ou a área de toque; nada anima com reduzir movimento; ao
reconectar, nada anima; o estado mostrado é sempre o da visão.

## Leitor de tela

`role="grid"`, linhas `role="row"`, casas com `aria-label` "Linha L, coluna C, N, dado" / "Linha L,
coluna C, N" / "Linha L, coluna C, vazia, anotações 2 e 6" (+ ", repetido" com conflitos ligados),
`aria-selected` na selecionada, foco itinerante com setas; avisos em `aria-live="polite"`.

## Conexão

Sem conexão: "Reconectando…" sobre a área do jogo, grade e teclado inativos (FR-026); ao voltar, a
visão redesenha tudo (seleção local e lápis preservados).

## Garantias conferidas pelo E2E (`tests/e2e/layout.mjs`)

- 320×568 e 360×740 em retrato e paisagem baixa (~740×360): grade inteira, sem rolagem horizontal;
  teclado, Lápis, Apagar, Desfazer, Opções e Pausar ≥ 44 px; cronômetro visível.
- Tocar 20 casas sorteadas a 320 px não muda nenhum valor da grade (SC-007).
- Contraste dos números ≥ 4,5:1 em casa normal, destacada, mesmo número, selecionada e em conflito
  (SC-010), em cada tema disponível.
- Reduzir movimento emulado: nenhuma animação em execução depois de colocar um número e concluir.
- Capturas: jogador, host (ranking e classificação), paisagem, solução revelada; nos dois temas se a
  007 existir.
