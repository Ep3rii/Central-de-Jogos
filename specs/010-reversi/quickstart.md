# Quickstart: validar o Reversi

Referências: [spec](./spec.md) (US1–US4; FR-001–FR-032; SC-001–SC-012),
[regras](./contracts/reversi-rules.md), [cliente](./contracts/reversi-ui.md),
[modelo de dados](./data-model.md), [research](./research.md).

## Pré-requisitos

- Node.js ≥ 20 para testes e host desktop (≥ 24 só para gerar o APK).
- Para o app: `npm install`, JDK 21 e Android SDK; para o E2E de layout, Playwright (fora do
  `npm test`, como na 006).

## Automático

```bash
npm test
```

Esperado: todos passam, incluindo:

- **Regras** (`tests/reversi.test.js`): posição inicial (d4/e5 brancas, d5/e4 pretas, 2 × 2, vez das
  pretas); `coord`/`idx`; viradas em cada uma das 8 direções e em várias ao mesmo tempo; sem cadeia;
  recusas com as 5 mensagens; passe automático com `pass` preenchido; dois passes = fim `blocked`
  com casas vazias; tabuleiro cheio (`full`, 64 peças); jogador zerado (`wipeout`); empate 32 × 32 e
  empate em bloqueio; `counts` = 4 + `ply`; coerência `legalMoves` × `applyMove` em posições
  geradas com semente; estado recebido nunca alterado; `viewFor` com `moves` só para o assento da
  vez (SC-002, SC-003).
- **Computador** (`tests/reversi-ai.test.js`): três níveis expostos; só jogadas legais (inclusive
  logo após um passe); mesma escolha pelo estado e por `viewFor`; canto tomado por médio e difícil
  quando disponível; final exato do difícil (≤ 8 casas vazias); séries curtas (40 partidas por par) com médio > fácil,
  difícil > médio e difícil > fácil em ≥ 70% das decididas; maior tempo de escolha < 250 ms
  em Node (impresso na saída; ≈ 4× no aparelho de referência + atraso de até 900 ms ≤ 2 s).
- **Base** (`tests/reversi-match.test.js`): partida pvp completa pela base; mesa cpu em que o humano
  passa e o computador joga duas vezes seguidas; demonstração difícil × fácil só na visão do host e
  fora do placar; revanche com cores trocadas; "quem ganha fica" com empate (os dois ao fim da fila);
  reconexão com passe enquanto o jogador está fora; 8 jogadores em 4 mesas com visões montadas em
  < 1 s (SC-011).
- **Catálogo** (`tests/catalog-meta.test.js`): `reversi` com `playersLabel`, `shortDescription` (≤ 90,
  uma frase) e `color: 'cream'`; teste de vizinhos verde.
- **Versão** (`tests/app-version.test.js`): 3.x.0 igual nos quatro arquivos, `versionCode` maior.

Série completa do computador (obrigatória antes do release; SC-005):

```bash
JUNTAAI_FULL_SERIES=1 node --test tests/reversi-ai.test.js
```

Esperado: 200 partidas por par (100 aberturas × 2 cores), ordem dos níveis ≥ 70% das decididas nos
três pares; anotar no `tasks.md` as porcentagens e o maior tempo de escolha.

E2E de layout (fora do `npm test`):

```bash
node tests/e2e/layout.mjs
```

Esperado, nos cenários `reversi`: tabuleiro inteiro e sem rolagem horizontal em 320×568, 360×640,
paisagem baixa (ex.: 640×320) e tablet (ex.: 800×1280); controles fora do tabuleiro ≥ 44 px; em
320 px, tocar uma casa marcada **não** envia jogada até "Jogar aqui" (0 envios sem confirmação,
SC-007); em tablet, um toque envia; contraste ≥ 3:1 peça/casa e marcada/comum em cada tema
disponível (SC-008); com `prefers-reduced-motion: reduce`, nenhuma animação roda e o destaque da
última jogada aparece (SC-009); capturas em `tests/e2e/out/`.

## Manual — host no computador

1. `npm start` e abra `http://localhost:8080/host`; em 3 abas anônimas (ou celulares), entre como
   Ana, Beto e Caio.
2. Na central, o cartão **Reversi** aparece com a arte própria, a cor creme, "Em duplas por mesa ou
   contra o computador" e a descrição curta em até 2 linhas a 320 px.
3. Inicie o Reversi em **Escolha do host** com Ana × Beto: 2 × 2, vez das pretas, casas marcadas só
   no aparelho de quem joga; Caio assiste sem marcas.
4. Ana (largura de celular, 320–360 px) toca uma casa marcada: vê a seleção e a prévia; toca outra
   marcada: a seleção troca; toca "Jogar aqui": as peças viram em todos os aparelhos e ficam
   destacadas. Beto tenta jogar fora da vez: "Não é a sua vez.".
5. Abra **Como jogar** no jogador, no espectador e no host: 5 tópicos.
6. Continue até um passe (ou use o computador para chegar mais rápido): aviso "<cor> sem jogada — a
   vez passou" em todos, sem toque.
7. Ao fim: contagem final ("Pretas N × M Brancas") e motivo; mascote comemorando no vencedor; placar
   da sessão atualizado. Aceite a revanche: cores trocadas.
8. Troque para **Quem ganha fica** e para **Mesas simultâneas** com 5 jogadores (2 mesas + 1 contra o
   computador); confira a fila e o empate (se ocorrer) mandando os dois ao fim.
9. No host, inicie a **demonstração** difícil × difícil: lances a cada ~1 s, sem contar no placar.

## Manual — app (emulador e 2 aparelhos reais; SC-012)

1. `npx cap sync android` e `android/gradlew.bat assembleDebug`; instale por cima da versão anterior
   (sem desinstalar): nome e último jogo preservados.
2. Host no app, jogador no outro aparelho (app ou navegador). Repetir os passos 3–7 acima.
3. **Computador**: jogar uma partida em cada nível; no aparelho host de referência, nenhuma jogada
   do computador demora mais de 2 s (observar também a demonstração difícil × difícil, em que os
   lances devem chegar em ritmo regular).
4. **Desconexão**: com a vez do jogador, bloquear a tela 1 min e voltar: tabuleiro atual, sem
   repetir animações, seleção descartada. Passe enquanto ele está fora: o aviso aparece ao voltar.
   Mais de 5 min: o adversário pode reivindicar.
5. **Tela e tema**: girar para paisagem baixa (tabuleiro, vez e "Jogar aqui" visíveis sem rolar);
   trocar o tema (se a 007 existir) no meio da partida sem perder a seleção; ligar "reduzir movimento"
   no Android e conferir peças trocando sem animação.
6. **Leitor de tela** (TalkBack): casas anunciadas como "d4, branca" / "c3, vazia, jogada possível";
   jogada e passe anunciados.
7. **Primeira jogada (SC-010)**: uma pessoa que nunca jogou Reversi no app recebe o aparelho no
   início da partida; com cronômetro, ela faz a primeira jogada em menos de 1 min só com as casas
   marcadas e "Como jogar".
8. O dono do produto aprova; registrar em `PENDENCIAS.md` o que der problema.
