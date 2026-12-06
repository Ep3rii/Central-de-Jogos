# Quickstart: validar as Damas

Referências: [spec](./spec.md) (US1–US5, FR-001–FR-030, SC-001–SC-010), [plano](./plan.md),
[contratos](./contracts/), [modelo de dados](./data-model.md).

## Pré-requisitos

- Node.js ≥ 20 para testes e host desktop (≥ 24 só para gerar o APK, exigência do Capacitor CLI).
- Para o app: `npm install`, JDK 21 e Android SDK.
- Para o E2E de layout: Playwright disponível na máquina (fora do `npm test`, como na 005/006).

## Automático

```bash
npm test
```

Esperado: todos passam, incluindo (além dos testes que já existiam, sem mudança de resultado):

- **Regras, oficial e caseira** (`tests/damas.test.js`, SC-001): posição inicial; movimento simples;
  "Captura obrigatória"; captura para trás da pedra; captura múltipla com retirada ao fim; peça pulada
  uma só vez e bloqueando a casa; "Continue capturando"; lei da quantidade ("Capture o maior número de
  peças") e escolha livre entre máximos (oficial); escolha livre de qualquer captura (caseira); dama
  voadora e pouso em qualquer casa depois da peça (oficial); dama de uma casa e recusa à distância
  (caseira); promoção só ao fim do lance e pedra que passa pela última fileira sem promover; vitória
  "sem peças" e "sem lances" (inclusive logo no início da vez); `legalMoves` coerente com `applyMove`;
  estado congelado não muda.
- **Empates** (`tests/damas-draws.test.js`, SC-001, SC-009): repetição tripla com o mesmo lado na vez
  (e não com o lado trocado); 20 lances de damas de cada jogador (zera com movimento de pedra ou
  captura); final de 1 ou 2 damas contra 1 após 5 lances de cada (recomeça com captura dentro da
  configuração); contadores `kingMovesLeft` e `endgameLeft` na visão.
- **Proposta de empate na base** (`tests/match-draw-offer.test.js`): ver
  [contracts/draw-offer.md](./contracts/draw-offer.md#testes-testsmatch-draw-offertestjs); Jogo da
  Velha sem mudanças.
- **Seleção do cliente** (`tests/damas-selection.test.js`): peças jogáveis, próximos pousos, peças
  puladas, lance completo e único (sequências que passam pelas mesmas casas), `needsConfirm` (43 →
  sim, 44 → não).
- **Catálogo** (`tests/catalog-meta.test.js`): Damas com `playersLabel`, `shortDescription` ≤ 90
  terminando em ponto, cor da paleta, opção `variant` com padrão `oficial`; `style.css` das Damas sem
  cor literal.
- **Computador — série curta** (`tests/damas-ai.test.js`, SC-003, SC-004, SC-009): nas duas variantes,
  difícil × médio e médio × fácil com N = 12 cada, semente fixa: 100% dos lances legais, ≤ 250 ms por
  lance no Node, toda partida termina antes de 1 000 meio-lances, o nível mais forte vence ≥ 70% das
  decididas e ≥ 25% das partidas são decididas.

### Série longa do computador (antes do release)

```bash
JUNTAAI_SERIE_LONGA=1 node --test tests/damas-ai.test.js
```

(No PowerShell: `$env:JUNTAAI_SERIE_LONGA='1'; node --test tests/damas-ai.test.js`.)

Esperado: N = 100 por par e por variante (400 partidas), mesmas garantias; registrar vitórias,
empates e tempo máximo na tarefa de validação (medida oficial de SC-004).

### E2E de layout

```bash
node tests/e2e/layout.mjs
```

Esperado (ver [contracts/damas-ui.md](./contracts/damas-ui.md#e2e-testse2elayoutmjs)): em 320×568,
360×740, 412×915 e paisagem baixa, tabuleiro inteiro com o status, sem estouro horizontal, botões fora
do tabuleiro ≥ 44 px, prévia com "Confirmar" quando a casa < 44 px (o lance enviado é o confirmado),
nenhuma animação em execução com movimento reduzido; capturas em `tests/e2e/out/` nos dois temas
quando a 007 existir.

## Manual — host no computador

1. `npm start` e abra `http://localhost:8080/host`; em 3 abas anônimas (ou celulares), entre como
   Ana, Beto e Caio.
2. Inicie **Damas** deixando **Regra: Oficial** (padrão) → modo **Mesas simultâneas**. Confira o selo
   "Regra oficial" nos jogadores, no espectador e no host, e o "Como jogar" com as regras da oficial.
3. Na mesa sorteada: as brancas começam; cada jogador vê as próprias peças embaixo; o espectador e o
   host veem as brancas embaixo.
4. Jogue até uma captura: o movimento simples é recusado com "Captura obrigatória" e só as peças que
   capturam ficam destacadas. Monte uma captura múltipla tocando os pousos em ordem: as puladas ficam
   marcadas e saem juntas ao fim; o último lance fica destacado nos três aparelhos em menos de 1 s.
5. Com duas sequências de quantidades diferentes, tente a menor: "Capture o maior número de peças".
6. Leve uma pedra à última fileira terminando o lance: vira dama (coroa); jogue a dama à distância.
7. Proponha empate na sua vez: o adversário vê o pedido; recuse e tente propor de novo antes de jogar
   (recusado); jogue, proponha de novo e aceite: "Empate por acordo"; o placar conta empate.
8. **Revanche**: as cores invertem (quem estava de pretas começa de brancas) e a variante é a mesma.
9. Quem sobrou: **jogar contra o computador** em cada nível; o computador responde em até 2 s e não
   há "Propor empate" nessa mesa. Desista de uma partida: o computador vence "por desistência" e o
   placar mostra "vs. computador" separado.
10. Feche e reabra a aba de um jogador com um pedido de empate pendente, em menos de 5 min: a partida
    e o pedido continuam; a seleção que estava aberta foi descartada.
11. No host, abra a **demonstração** (médio × difícil): corre num ritmo de ~1 lance por segundo, não
    aparece para os jogadores e não conta no placar.
12. Encerre o jogo e inicie Damas de novo com **Regra: Caseira**: a dama anda e captura só uma casa
    (lance à distância recusado), qualquer captura é aceita sem a lei da quantidade, mas a sequência
    vai até o fim; o "Como jogar" mostra as diferenças. O placar da sessão continua.
13. Monte um final de damas (ou jogue contra o computador até ele): o contador "Empate em N lances"
    aparece e a partida empata sozinha ao chegar a zero.

## Manual — app Android e aparelhos reais (SC-010)

Gere o APK (`npx cap sync android` e `android/gradlew.bat assembleDebug`), instale por cima da versão
anterior e, com 2 celulares (um como host com "Jogar também", o outro pelo app ou pelo navegador):

- uma partida completa em cada variante entre os dois celulares;
- uma partida contra o computador;
- revanche, desistência, proposta de empate (recusar e aceitar) e reconexão (sair e voltar);
- leitura do tabuleiro em 320 px (ou o menor aparelho disponível), em retrato com "Confirmar" e em
  paisagem baixa;
- nos temas claro e escuro (quando a 007 existir) e com "reduzir movimento" ligado: peças, coroa e
  destaques legíveis, nenhuma animação;
- SC-005: uma pessoa que já sabe jogar damas e nunca usou a central faz o primeiro lance em menos de
  1 min a partir do lobby, sem ajuda (cronometrar).

O dono do produto aprova a leitura do tabuleiro e registra o resultado em `PENDENCIAS.md` (P9).
