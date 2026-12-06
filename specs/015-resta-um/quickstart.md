# Quickstart: validar o Resta Um

Guia de validação da feature 015. Regras e mensagens: [contracts/puzzle-rules.md](./contracts/puzzle-rules.md);
ações e visão: [contracts/puzzle-protocol.md](./contracts/puzzle-protocol.md); telas:
[contracts/resta-um-ui.md](./contracts/resta-um-ui.md); entidades: [data-model.md](./data-model.md).

## Pré-requisitos

- Node.js ≥ 20 (testes e host desktop); Node ≥ 24 e JDK só para gerar o APK.
- Playwright instalado fora do projeto, só para o E2E de layout (como nas features 005 e 006).
- Para o manual: 2 celulares Android na mesma rede (um com o app como host) e, se possível, um
  terceiro aparelho ou navegador como jogador.

## Automático

```text
npm test
```

Esperado: todos os testes passam, incluindo os novos:

| Arquivo | Confere |
| --- | --- |
| `tests/resta-um.test.js` | Tabuleiro inicial (33 casas, 32 peças, centro vazio); pulos legais nos 4 sentidos; recusa de diagonal, distância errada, sobre casa vazia, destino ocupado, fora da cruz (mensagens do contrato); imutabilidade; `legalMoves` × `applyMove`; `undo` até o início; `stuck` com várias peças e com 1 peça fora do centro; a sequência fixa de `tests/resta-um-fixtures.js` termina em `perfect` (SC-002); `rankKey`; `howTo` nos dois modos; frases de `rating`. |
| `tests/puzzle-race.test.js` | Com relógio simulado: contagem de 3 s, jogadas recusadas na contagem, mesmo tabuleiro para todos, tempo medido pelo host; fim por todos concluírem, por tempo e por `endRace`; classificação do FR-013 (perfeitos por tempo, concluídos por peças e tempo, "não concluiu" por peças e `lastChangeMs`, empates divididos) igual em todas as visões (SC-003); participante não recebe o ranking ao vivo nem o tabuleiro de outro; chegada no meio vira espectador; saída tira do ranking e encerra a corrida se era o último; host jogando também; `endGame` no meio sem resultado; desistir = "não concluiu"; `stuck` no fim do tempo = concluído; `endRace` na contagem cancela; prazos pelo relógio simulado (+ `t.mock.timers`). |
| `tests/puzzle-free.test.js` | Tabuleiro na hora, sem contagem; `newBoard`; progresso do host sem posições; "perfeito ×N"; `newBoard` recusado na corrida; troca de modo descarta tabuleiros; livre não mexe no placar. |
| `tests/puzzle-reconnect.test.js` | Queda e volta em até 5 min com o mesmo tabuleiro; tempo da corrida sem pausa (SC-006); "sem conexão" no ranking; quem não volta fica "não concluiu"; `holdsPlayer` verdadeiro só durante a corrida, com `hub.sweepStale` e `REMOVE_AFTER` reais; no livre, remoção normal e tabuleiro novo ao voltar. |
| `tests/puzzle-scoreboard.test.js` | Corridas, vitórias (empate no 1º conta para todos), melhor resultado e perfeitos; sobrevive a `endGame` + `startGame` na mesma sala; outra sala começa vazia. |
| `tests/puzzle-load.test.js` | 8 jogadores fazendo pulos: visão do host e dos jogadores montada em < 1 s (SC-001). |
| `tests/catalog-meta.test.js` | `playersLabel`, `shortDescription` (≤ 90, uma frase, termina em ponto) e cor sem repetir vizinhos. |

E2E de layout (fora do `npm test`, app simulado):

```text
node tests/e2e/layout.mjs
```

Esperado, para o Resta Um no jogador, no host e no "Jogar também": tabuleiro inteiro sem rolagem
horizontal em 320×640, 360×740 e 412×915; em paisagem baixa (740×360 e 568×320) tabuleiro, contador,
Desfazer e Encerrar visíveis sem rolar; botões fora do tabuleiro ≥ 44 px; com
`prefers-reduced-motion: reduce`, nenhuma animação em curso; contraste de peça e anel ≥ 3:1 com o
fundo do tabuleiro em cada tema disponível; capturas em `tests/e2e/out/015-*.png`.

## Manual (emulador e depois 2 aparelhos reais — SC-009)

1. **Catálogo**: em Criar sala, o cartão "Resta Um" tem ícone próprio, faixa de jogadores, descrição
   curta em até 2 linhas a 320 px e cor diferente dos vizinhos.
2. **Livre, sozinho (US1)**: iniciar no modo livre; tocar uma peça sem pulo ("Essa peça não tem
   pulo"); tocar uma peça com pulo e ver destinos marcados (contorno e marca); pular e ver o
   contador cair para 31 com vibração curta; Desfazer várias vezes até 32; jogar até "Sem
   movimentos" e encerrar; conferir peças, tempo e frase. Tocar "Novo desafio".
3. **Vitória perfeita**: repetir a sequência de `tests/resta-um-fixtures.js` e ver o encerramento
   automático com o mascote comemorando.
4. **Corrida (US2)** com host + 2 jogadores, limite 3 min: contagem 3-2-1 nos dois aparelhos;
   ranking ao vivo no host atualizando a cada pulo (< 1 s); jogadores sem ranking e sem tabuleiro
   alheio; um fica sem movimentos e encerra (concluído), o outro deixa o tempo acabar com pulos
   ainda possíveis ("não concluiu"); classificação final igual em todos; mascote comemorando para o
   1º. "Nova corrida" com outro limite: um jogador toca "Desistir" com pulos possíveis e fica
   abaixo de quem concluiu. "Nova corrida" de novo e "Encerrar corrida" durante o 3-2-1: corrida
   cancelada, placar sem mudança.
5. **Reconexão**: no meio de uma corrida, bloquear a tela de um jogador por 1 min; o host mostra "sem
   conexão"; ao voltar, mesmo tabuleiro e tempo que continuou contando.
6. **Chegada e saída**: um aparelho entra durante a corrida e vê o ranking com o mascote esperando;
   um participante toca "Sair" e o host vê "X saiu da sala".
7. **Troca de modo e placar (US3, US4)**: trocar para livre, terminar tabuleiros (host vê progresso e
   "perfeito ×N", sem posições); voltar para corrida (confirmação de descarte); abrir "Placar" e
   "Como jogar" no host e no jogador; encerrar o jogo e iniciar de novo: placar mantido.
8. **Host jogando também**: ativar "Jogar também"; o host aparece no ranking e o painel continua
   acessível.
9. **Telas e acessibilidade**: celular deitado (paisagem baixa) sem rolar; "reduzir movimento"
   ligado no sistema (pulo e contagem sem movimento); tema claro e escuro, se a spec 007 já
   existir.
10. **Encerrar no meio**: host encerra o jogo durante a corrida; todos voltam ao lobby e o placar não
    muda.

11. **Primeiro pulo** (SC-004): entregar o celular a alguém que nunca jogou, com o tabuleiro na
    tela, e cronometrar até o primeiro pulo aceito (meta: < 30 s, só com a tela e o "Como jogar").

Aprovação do dono em 2 aparelhos reais encerra a feature (SC-009).
