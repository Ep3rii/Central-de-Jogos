# Quickstart: validar a etapa 1 (base de partidas + Jogo da Velha + computador)

Referências: [spec](./spec.md) (US1, US2, US8; FR-001–FR-011, FR-010a/c/d), [contratos](./contracts/),
[modelo de dados](./data-model.md).

## Pré-requisitos

- Node.js ≥ 20 para testes e host desktop (≥ 24 só para gerar o APK, exigência do Capacitor CLI).
- Para o app: `npm install`, JDK 21 e Android SDK.

## Automático

```bash
npm test
```

Esperado: todos passam, incluindo:

- regras do Jogo da Velha (vitória em linha/coluna/diagonal, velha, jogadas ilegais);
- base de partidas: três modos, fila com empate, revanche com troca de assento, limites de rodada e
  troca de modo, entrada/saída no meio da rodada, espectadores voltando à lista, demo só no host;
- reconexão: prazo de 5 min com relógio simulado, reivindicação, e a central **não** remove o jogador
  sentado (teste com `hub.sweepStale` e os valores reais de remoção);
- aviso de conexão: uma notificação por queda, nenhuma depois de kick/saída;
- placar que sobrevive a encerrar e reiniciar o jogo;
- visão pública sem dados secretos (jogo fictício com segredo);
- computador: médio e difícil nunca perdem (exaustivo); médio × fácil vence ≥ 70% das decididas
  (N = 200, semente fixa); difícil × médio só empates (aceito); resposta ≤ 2 s com o atraso;
- carga: 8 jogadores em 4 mesas, visão montada em < 1 s (SC-008).

## Manual — host no computador

1. `npm start` e abra `http://localhost:8080/host`; em 3 abas anônimas (ou celulares), entre como
   Ana, Beto e Caio.
2. Inicie **Jogo da Velha** → modo **Mesas simultâneas**: o sorteio forma uma mesa e quem sobrar
   escolhe **jogar contra o computador (fácil)**.
3. Abra **Como jogar** no jogador, no espectador e no host: as regras resumidas aparecem.
4. Jogue na mesa sorteada: jogada fora da vez é recusada; a vitória destaca a linha; o placar atualiza.
5. Quem sobrou termina a partida contra o computador e passa a **assistir** à mesa da dupla sorteada
   (troca de mesa); quando ela termina, volta à lista de mesas.
6. Revanche na dupla sorteada: os jogadores trocam de assento e quem começa inverte.
7. Troque para **Quem ganha fica**: a fila aparece; vencedor fica, perdedor vai ao fim; num empate os
   dois vão ao fim.
8. **Escolha do host**: escolha dois jogadores; o terceiro assiste.
9. Feche e reabra a aba de um jogador em menos de 5 min: a partida continua de onde parou.
10. Feche a aba de um jogador no meio de uma partida: após 5 min, o adversário pode **reivindicar a
    vitória**; o jogador ausente continua na sala até isso acontecer.
11. No host, abra a **demonstração computador × computador** (difícil × difícil): termina em velha e
    não aparece para os jogadores.
12. No host, encerre o jogo no meio de uma partida: todas terminam sem vencedor e todos voltam ao
    lobby. Inicie de novo o Jogo da Velha: o placar da sessão continua.

## Manual — app Android

Repita os passos 2–8 com o host no app (`npx cap sync android` + `android/gradlew assembleDebug`) e
jogadores pelo app e pelo navegador; confira o tabuleiro em 320 px e no tablet, o seletor de modo e
as confirmações na identidade visual, e o "Jogar também" do host (P7) sentado numa mesa.
