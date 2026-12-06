# Quickstart: validar o Ludo

Referências: [spec](./spec.md), [plano](./plan.md), [contratos](./contracts/),
[modelo de dados](./data-model.md).

## Pré-requisitos

- Node.js ≥ 20 para testes e host desktop (≥ 24 só para gerar o APK, exigência do Capacitor CLI).
- Para o app: `npm install`, JDK 21 e Android SDK.
- Para o E2E de layout: Playwright instalado à parte (como nas features 005 e 006).

## 1. Testes automáticos

```bash
npm test
```

Esperado: todos passam, incluindo:

- `ludo-geometry`: 52 casas únicas e vizinhas, retas finais, casas seguras, bases, centro, giro.
- `ludo`: com dado programado — saída só com 6; 6 dá novo lançamento (também sem jogada); terceiro
  6 perde a vez e mantém as jogadas anteriores; captura simples e múltipla; casas seguras sem
  captura; reta final com número exato; passe automático com motivo; jogada única automática;
  barreiras desligadas (passa e captura as duas) e ligadas (não passa, não para, bloqueia a saída,
  desfaz, pulado não forma); sorteio de quem começa com desempate só dos empatados; fim com a quarta
  peça e `home` no resultado; ações ilegais recusadas com a mensagem do contrato (SC-002, SC-003).
- `ludo-ai`: legalidade; preferências do FR-032; ordenação do FR-031 em 400 partidas de 2 lugares
  por par (difícil × fácil ≥ 65%, difícil × médio ≥ 55%, médio × fácil ≥ 55%; taxas impressas);
  `ai.choose` ≤ 50 ms; 400 partidas só de computadores (2, 3, 4 lugares; barreiras ligadas e
  desligadas) terminam com vencedor (SC-005, SC-009).
- `ludo-match`: "uma mesa" de 2 a 4; completar com computadores; sozinho contra 1 a 3; mesas
  simultâneas 5 → 3+2, 7 → 4+3, 9 → 3+3+3; revanche com as mesmas cores e o próximo em sentido
  horário começando; queda → aguardando → 5 min → pulado → volta; saída → peças fora e a partida
  continua; passar o lugar ao computador; reivindicar com um só ativo; contra só computadores, 5 min
  → sem resultado; placar do FR-027 em todos os casos; 60 000 lançamentos com o `random` do host,
  cada face entre 15,7% e 17,7%, e número enviado pelo jogador ignorado (SC-004); visão igual para
  todos; 8 jogadores em 2 mesas de 4 com visão em < 1 s (SC-008); computador ≤ 2 s por ação com
  relógio simulado.
- `match-seats`: extensão genérica com jogo fictício de 3 lugares; `drawGroups`.
- Suítes existentes (Bingo, Jogo da Velha, base de partidas, catálogo) sem alteração (SC-010);
  `catalog-meta` cobre a ficha do Ludo e a cor dos vizinhos.

## 2. E2E de layout (Playwright, fora do `npm test`)

```bash
node tests/e2e/layout.mjs --only ludo
```

Esperado: em 320×640, 360×740, 740×360 e 1024×768, tabuleiro inteiro sem rolagem horizontal,
controles de jogada ≥ 44 px, selo de barreiras visível, nenhuma animação com movimento reduzido;
capturas em `tests/e2e/out/018-ludo-*.png` (SC-007).

## 3. Host desktop no navegador

1. `npm start` e abra `http://localhost:8080/host`; em 4 abas anônimas (ou celulares), entre como
   Ana, Beto, Caio e Duda.
2. Em **Criar sala**/lista de jogos, confira a ficha do Ludo em 320 px: faixa "De 2 a 4 por mesa,
   com o computador completando lugares", descrição em até 2 linhas, cor diferente dos vizinhos.
3. Inicie o **Ludo** com Barreiras desligadas → modo **Uma mesa** → marque Ana, Beto e Caio + um
   **Computador (médio)** → iniciar. Cada um vê a sua cor; Duda assiste.
4. Sorteio de quem começa: cada um toca **Jogar o dado**; o maior começa (force um empate jogando
   várias vezes até ver o desempate só entre os empatados).
5. Jogue: com 1–5 e todas as peças na base, a vez passa sozinha com o motivo; com 6, escolha entre
   **Tirar peça da base** e andar; jogue de novo; observe um terceiro 6 perder a vez; capture uma
   peça fora das casas seguras; pare numa estrela com peça adversária (sem captura); chegue à reta
   final e tente um número maior que o que falta (peça indisponível).
6. Toque **Jogar o dado** fora da vez (recusado) e numa peça que não pode andar (aviso, nada muda).
7. Feche a aba de Caio: "aguardando Caio" na vez dele; reabra antes de 5 min → continua. Feche de
   novo e espere 5 min → Caio é **pulado**; no host, **Passar ao computador** (fácil); Caio volta e
   assiste.
8. Ana sai da sala: as peças dela somem e a partida continua; no fim, o placar conta derrota para
   Ana e tudo vai para "vs. computador" (a mesa começou com computador).
9. Termine a partida: vencedor com mascote "comemorando"; resultado com peças no centro de cada um.
   Peça **Revanche**: como Ana saiu da sala, ela é recusada com "Nem todos os jogadores estão na
   sala." (FR-025). Ana entra de novo na sala.
10. Encerre o jogo, inicie o Ludo de novo com **Barreiras ligadas** e "Uma mesa" com Ana, Beto e Caio:
    selo e "Como jogar" mostram "ligadas"; forme uma barreira e confira que nenhuma peça passa nem
    para nela, e que ela se desfaz quando uma peça sai. Termine a partida e peça **Revanche**: todos
    aceitam, as cores são as mesmas, começa o próximo em sentido horário e o selo continua
    "ligadas".
11. **Mesas simultâneas** com 5 a 7 abas: mesas equilibradas (ex.: 7 → 4 + 3), painel do host com
    cores, vez e peças no centro de cada mesa; um espectador troca de mesa.
12. Uma aba sozinha: **Jogar contra o computador** com 3 adversários (fácil, médio, difícil).
13. No host, **demonstração** com 4 computadores: roda só na tela do host e não conta no placar.
14. No host, encerre o jogo no meio: todas as mesas terminam sem vencedor e todos voltam ao lobby.

## 4. Emulador e aparelhos reais

- `npx cap sync android` e `android/gradlew.bat assembleDebug`; instalar por cima da versão atual.
- Repetir os passos 3–9 com o host no app e jogadores pelo app e pelo navegador; conferir 320 px,
  paisagem baixa, tema claro e escuro (se a 007 existir), "reduzir movimento" e leitor de tela
  (número do dado, vez, jogada, captura, chegada ao centro).
- **SC-011**: o dono joga em 2 aparelhos reais, com e sem barreiras, com computadores completando até
  4 lugares, revanche, reconexão (sair e voltar), passar o lugar de quem saiu ao computador e
  encerrar no meio, e aprova o jogo.

## Critério de pronto

`npm test` verde; E2E `ludo` verde com capturas revisadas; passos manuais 3–14 sem desvio; SC-011
aprovado pelo dono; `PENDENCIAS.md` atualizado (P9, etapa do Ludo) e versão 3.x.0 publicada.
