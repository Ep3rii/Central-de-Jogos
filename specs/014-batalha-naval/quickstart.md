# Quickstart: validar a Batalha Naval

Referências: [spec](./spec.md) (US1–US5; FR-001–FR-032; SC-001–SC-010), [plano](./plan.md),
[contratos](./contracts/), [modelo de dados](./data-model.md), [pesquisa](./research.md).

## Pré-requisitos

- Node.js ≥ 20 para testes e host desktop (≥ 24 só para gerar o APK, exigência do Capacitor CLI).
- Para o E2E de layout: Playwright disponível localmente (fora do `npm test`, como na 005/006).
- Para o app: `npm install`, JDK 21 e Android SDK; 2 celulares Android na mesma rede (um deles
  pequeno, de 360 px ou menos) e, se possível, um tablet ou navegador de computador como espectador.

## Automático

```bash
npm test
```

Esperado: todos passam, incluindo:

| Arquivo | O que prova |
| --- | --- |
| `tests/naval-fleet.test.js` | Frotas inválidas recusadas com a mensagem certa: fora da grade, sobreposição, navios encostados em **cada uma das 8 direções**, composição errada; válidas aceitas; 10 000 frotas aleatórias 100% válidas, cada uma em < 5 ms (SC-002, SC-004); rótulos "A1", "C5", "J10". |
| `tests/naval.test.js` | Fases (`ready`, `unready`, início da batalha só com os dois prontos, frota fixa depois); assento 0 começa; vez alterna mesmo no acerto; recusas sem mudar estado nem vez (fora da vez, repetido, fora da grade, fora da fase); acerto anônimo; afundamento com nome e casas `#`; vitória "win" com `fleetSunk`; `legalMoves` coerente com `applyMove`; `howTo`. |
| `tests/naval-hidden.test.js` | **0 vazamentos** (SC-003): indistinguibilidade nas regras e na central real (visões, eventos, erros, reconexão, revanche, desistência, abandono, reivindicação, rodada encerrada, jogo encerrado) para adversário, 2 espectadores e tela do host; revelação no fim com resultado e não no `aborted`; demonstração com frotas só no host; reconexão devolve a mesma partida (SC-008). |
| `tests/naval-ai.test.js` | Computador só em casas livres, sem repetir, ≤ 100 tiros; cego à frota adversária (mesma visão ⇒ mesmo tiro); `ai.choose` ≤ 20 ms; médias de tiros em 500 frotas com margem ≥ 5 entre níveis; confrontos diretos ≥ 70% (SC-006). As médias medidas aparecem na saída. |
| `tests/naval-placement.test.js` | Rascunho do cliente: prévia dentro da grade ao tocar, girar com motivo, setas, Confirmar só válido, mover/retirar/limpar, "Faltam N navios", aleatório; `style.css` sem cores fixas. |
| `tests/match-waiting.test.js` | Extensões da base (`waitingOn`, `info`, `waiting`) com o jogo fictício "Simultâneo"; Jogo da Velha idêntico ao da 3.1.0. |
| `tests/match-load.test.js` | 8 jogadores em 4 mesas de Batalha Naval: visões de todos em < 1 s por tiro; visão de uma mesa ≤ 1 KB (SC-001). |
| `tests/match-ui.test.js`, `tests/catalog-meta.test.js` | `texts.win`; metadados da Batalha Naval (faixa, descrição ≤ 90 caracteres em frase completa, cor sem repetir vizinhos). |

E2E de layout (fora do `npm test`):

```bash
node tests/e2e/layout.mjs
```

Esperado: posicionamento e batalha da Batalha Naval em 320×568, 360×740, paisagem baixa e tablet em
paisagem — grade inteira sem rolagem horizontal, controles fora da grade ≥ 44 px, seletor Minha
frota/Alvo nas estreitas e duas grades nas largas, contraste ≥ 3:1 dos estados contra o mar e sem
animação com `reducedMotion: 'reduce'`; capturas nos dois temas quando a 007 existir (SC-007, SC-009).

## Manual — host no computador

1. `npm start` e abra `http://localhost:8080/host`; em 3 abas anônimas (ou celulares), entre como
   Ana, Bia e Caio. Inicie **Batalha Naval** no modo **Escolha do host** com Ana × Bia; Caio assiste.
2. **Como jogar** no jogador, no espectador e no host: grade, frota, regra de não encostar, tiros
   alternados, avisos e vitória.
3. **Posicionamento** (US1): Ana posiciona à mão — escolhe o Porta-aviões, toca uma casa perto da
   borda (a prévia aparece dentro da grade), gira até sair da grade ("O navio sai da grade."), encosta
   um navio na diagonal de outro ("Os navios não podem se encostar."), confirma os 5; Pronto fica
   inativo com "Faltam N navios" até o fim. Bia toca **Aleatório** várias vezes e Pronto. Caio e o
   host veem só "posicionando/pronto". Ana toca Pronto, depois **Editar frota**, muda um navio e
   Pronto de novo: a batalha começa para as duas ao mesmo tempo.
4. **Batalha** (US2): de quem é a vez aparece nos três aparelhos e no host; Bia tenta disparar fora da
   vez ("Aguarde sua vez."); Ana marca uma casa, troca a marca e dispara; atira de novo numa casa já
   atingida ("Você já atirou nessa casa.", e continua a vez dela). Confira "Água", "Acertou!" (Ana não
   sabe qual navio; Bia sabe: "O adversário acertou seu Cruzador em C5") e "Afundou o Destróier!" com
   as casas afundadas e o navio fora dos restantes.
5. Durante a batalha, em Caio e no host, nenhuma casa de navio não atingida aparece (as ferramentas do
   navegador também não mostram nada no JSON recebido). Jogue até o fim: "Você venceu! Afundou toda
   a frota.", as duas frotas reveladas para todos da mesa, tiros/acertos/pontaria de cada uma.
6. **Revanche**: posicionamento novo, nada da frota anterior aparece, e quem começa inverte.
7. Feche e reabra a aba de Bia em menos de 5 min, uma vez no posicionamento (já pronta) e outra na
   batalha: a frota confirmada, os tiros dos dois lados e a vez voltam iguais (SC-008).
8. Ana **desiste** no posicionamento de uma partida nova: Bia vence ("Desistência") e as frotas
   confirmadas aparecem. Numa partida seguinte, o host **encerra a rodada** no meio: sem vencedor e
   nada revelado.
9. **Computador** (US3): Caio joga contra o computador nos níveis fácil, médio e difícil: a frota do
   computador fica pronta sozinha em menos de 1 s, cada tiro vem depois de uma pausa curta (≤ 2 s); o
   médio persegue um navio atingido, o difícil não atira em volta de navios afundados.
10. **Demonstração** no host (difícil × fácil): os dois posicionam e disparam até o fim, com as duas
    frotas visíveis só no host; o placar não muda.
11. **Mesas simultâneas** com 6 abas (3 mesas) e **Quem ganha fica** com 3 abas (vencedor fica, o
    próximo da fila entra e novo posicionamento começa) (US4). O placar conta vitórias e derrotas
    entre jogadores e mostra as partidas contra o computador à parte.

## Manual — app Android e telas

1. Gere o APK (`npx cap sync android` e `android/gradlew.bat assembleDebug`) e instale por cima da
   versão anterior; abra a sala no app e entre com o segundo celular pelo app e um navegador como
   espectador.
2. No celular pequeno em retrato: grade inteira sem rolagem horizontal; seletor **Minha frota / Alvo**;
   na vez do jogador a tela vai para Alvo; um tiro recebido avisa sem trocar a grade (US5).
3. Gire para paisagem baixa: a grade cabe na altura e os controles ficam ao lado; a casa marcada e a
   prévia continuam. No tablet (ou janela larga), as duas grades lado a lado.
4. Com "reduzir movimento" ligado no Android, nenhum tiro anima; desligado, água, acerto e afundamento
   têm animações curtas, e as casas do navio afundado continuam na grade depois da animação. Vibração curta ao disparar e ao ter um navio atingido.
5. Com o tema claro e o escuro (quando a 007 existir), troque o tema no meio da partida: as cores
   mudam na hora e água, acerto e afundado continuam distinguíveis (também em escala de cinza, pela
   forma).
6. Com o TalkBack, navegue pela grade: cada casa é lida com coordenada e estado; resultados de tiros
   são anunciados.
7. **SC-010**: o dono joga partidas completas entre duas pessoas e contra o computador nos 3 níveis,
   com reconexão, revanche e um espectador, e aprova o posicionamento, a troca de grades e os avisos
   em celular pequeno antes de a etapa ser marcada como concluída. Na mesma rodada, uma pessoa que
   nunca jogou na central mede o **SC-005**: pelo Aleatório, frota pronta e primeiro tiro em menos de
   1 min; à mão, os 5 navios num celular de 360 px em menos de 2 min, sem navio fora da casa
   pretendida.
8. **Host que também joga** (P7): o host entra numa mesa pelo próprio painel; a tela dele mostra só a
   própria frota e a visão pública da mesa, nunca a frota do adversário antes do fim.
