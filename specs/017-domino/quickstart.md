# Quickstart: validar o Dominó

Roteiro de validação da feature 017. Regras: [contracts/domino-rules.md](./contracts/domino-rules.md);
extensão da base: [contracts/match-multiseat.md](./contracts/match-multiseat.md); tela:
[contracts/domino-board-ui.md](./contracts/domino-board-ui.md); critérios: [spec.md](./spec.md).

## Pré-requisitos

- Node.js ≥ 20 (testes e host desktop); Node ≥ 24 e Android SDK só para gerar o APK.
- Playwright instalado à parte, só para o E2E de layout (fora do `npm test`).
- Para o teste final: 2 celulares Android na mesma rede, com a versão desta entrega.

## 1. Testes automáticos

```bash
npm test
```

Esperado: todos passam, incluindo

| Arquivo | Confere |
| --- | --- |
| `tests/domino.test.js` | 28 peças e valores (1\|6 = 6, 3\|3 = 9, 6\|5 = 30, 6\|6 = 36, branco = 0); distribuição 7 por jogador e monte de 14/7/0; abertura pela sena, pela maior carroça e pela maior peça sem carroças; encaixe e escolha de ponta; todas as recusas com as mensagens do contrato (SC-002); compra uma por vez, recusa com peça jogável, com 4 e com monte vazio; passe automático; batida com 2, 3 e 4; trancado com vencedor e empatado, por jogador e por dupla; pontos do "100 pontos" iguais à soma das mãos adversárias, sem o parceiro; quem começa a rodada seguinte em cada caso; fim em 6 rodadas e em ≥ 100 (SC-003); `setAway` pula e passa a vez; imutabilidade; `legalMoves` × `applyMove`; `howTo` com o modo; `tileLabel` e `describe`. |
| `tests/domino-hidden.test.js` | Visão de cada assento, do parceiro, de espectador e do painel do host (e do "Jogar também") em todas as fases: nenhuma peça de outra mão nem do monte antes do fim da rodada; monte nunca revelado; eventos sem peça (SC-004). |
| `tests/domino-sim.test.js` | 300 partidas com semente fixa (2, 3 e 4 jogadores × 2 modos): sempre terminam com vencedor, nenhuma rodada travada, conservação das 28 peças a cada passo; média de jogadas por partida no relatório (SC-005). |
| `tests/domino-match.test.js` | Com a base: "uma mesa" com 2, 3 e 4 (duplas sorteadas e escolhidas), "mesas simultâneas" com 5 a 10 jogadores (tamanhos da US4), quem ganha fica recusado, intervalo de 15 s e "Próxima rodada" de todos, desconexão de 5 min → pulado, volta → joga na vez seguinte, saída e desistência → pulado, abandono com um só lado ativo, jogar de novo com as mesmas duplas e "Sortear duplas de novo", placar da sessão por dupla, encerrar pelo host sem placar, 8 jogadores em 2 mesas de 4 com visão em < 1 s (SC-008, SC-009). |
| `tests/match-multiseat.test.js` | Extensão genérica com um jogo fictício de 2 a 4 assentos: validação das regras, `groupSizes`, `players`/`teams`, `winners` no placar, `absence: 'skip'`, `interval`/`resume`/`ready`, `rematchSeats: 'keep'`, filtro de modos, `NEED_TWO` sem computador, visão com `cpu`, `seatRange`, `teams` e `pause`. |
| `tests/match-ui.test.js` | `outcomeText` com `winners` e duplas; `turnText` sem rótulo; textos do Jogo da Velha iguais aos de antes. |
| `tests/domino-layout.test.js` | `lineLayout` para 1 a 28 peças (com e sem carroças) em 288, 328 e 700 px de largura: nada passa da largura, meia-peça ≥ 14 px, fileiras alternando o sentido. |
| `tests/catalog-meta.test.js` | Ficha do Dominó (faixa sem "1+", descrição curta ≤ 90 caracteres numa frase, cor da paleta) e vizinhos sem cor repetida. |
| `tests/velha*.test.js`, `tests/bingo.test.js`, `tests/match-*.test.js` existentes | Inalterados e passando (SC-010). |

## 2. E2E de layout (Playwright)

```bash
node tests/e2e/layout.mjs
```

Esperado nos tamanhos do script (320×640, 360×740, 412×915, 800×1280, 1280×800, 568×320, 640×360,
740×360, 915×412), para jogador e "Minha jogada" do host, com mão de 7 e de 21 peças e linha de 28
(posições montadas por teste):

- nenhuma rolagem horizontal da página;
- cada `.domino-tile` da mão e cada botão (Comprar, Encostar, Próxima rodada, Como jogar) ≥ 44 px;
- `.domino-ends` e o indicador de vez visíveis sem rolar, inclusive em paisagem baixa;
- com mão de 21, só `.domino-hand` rola;
- capturas em `tests/e2e/out/` (nos dois temas, se a 007 já estiver entregue).

## 3. Host desktop no navegador (fumaça)

```bash
node server/index.js
```

1. Abrir o endereço do console, Criar sala com **Dominó** (cartão com a faixa "De 2 a 4 por mesa;
   com 4, em duplas" e a descrição curta em até 2 linhas em 320 px); deixar "6 rodadas".
2. Abrir 2 jogadores em outras abas. Modo "Uma mesa", marcar os dois, iniciar.
3. Conferir: cada um vê só a própria mão (7 peças) e o monte com 14; quem tem a sena começa e só ela
   está ativa; uma peça que encaixa numa ponta vai com um toque; peça que encaixa nas duas pontas
   mostra "Encostar no X/Y"; peça que não encaixa é recusada com "Essa peça não encaixa.".
4. Sem peça: tocar Comprar até poder jogar; com peça, Comprar recusa "Você tem peça para jogar.".
   Esvaziar o monte: a vez passa sozinha com "<nome> passou".
5. Bater: as mãos aparecem com os valores; "Próxima rodada" dos dois começa a rodada seguinte antes
   dos 15 s; quem bateu começa e pode abrir com qualquer peça.
6. Encerrar o jogo e iniciar de novo em "100 pontos": conferir no fim de rodada as peças contadas,
   os pontos ganhos e o acumulado; jogar até alguém passar de 100.
7. Com 4 abas: "Uma mesa" com os 4, "Eu escolho" as duplas; conferir parceiros frente a frente, sem
   monte nem Comprar, passe automático, vitória da dupla e placar da sessão para os dois.
8. Com 7 abas: "Mesas simultâneas" forma 4 + 3; um espectador troca de mesa; o painel do host não
   mostra nenhuma peça de mão.
9. Fechar uma aba de jogador no meio: a mesa espera e mostra o tempo; depois de 5 min (ou com o
   relógio dos testes) ele é pulado; com 2 jogadores, o outro vence por abandono.

## 4. Emulador e aparelhos reais (SC-011)

- APK: `npx cap sync android` e `android/gradlew.bat assembleDebug`; instalar por cima da versão
  anterior.
- O dono joga em **2 aparelhos reais**: partidas de 2 jogadores em "6 rodadas" e "100 pontos" com
  compra do monte, passe com monte vazio, batida, jogo trancado, jogar de novo, reconexão (sair e
  voltar) e encerrar no meio; uma partida de 3 ou 4 jogadores completando os lugares com abas do
  navegador; aprova antes de a feature ser marcada como concluída.
