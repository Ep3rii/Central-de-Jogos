# Quickstart: validar as animações (feature 008)

Referências: [spec](./spec.md), [API](./contracts/motion-api.md),
[telas e catálogo de momentos](./contracts/motion-ui.md), [modelo de dados](./data-model.md).

## Automático

```bash
npm test
```

Esperado: todos passam, incluindo:

- `tests/motion-core.test.js`: tokens de `motion-core.js` iguais às variáveis do `:root` de
  `app.css`; todo momento de `MOMENTS` aponta para um movimento de `MOTIONS` e respeita o teto da
  categoria (ui 300, jogo 600, celebração 3000, pressão 100); keyframes só com `transform`/`opacity`;
  `staggerDelays(n)` termina em ≤ 400 ms para n = 1..200; `dropDuration` ≤ 500; `slideDuration`
  ≤ 400; `flipSchedule(n)` ≤ 600; `listDiff` e `stepDirection` em todos os casos.
- `tests/motion-prefs.test.js`: `resolveMotion` nas 16 combinações (aparelho, app, oculto,
  suspenso) com o motivo certo; `readReduceMotion` com `"1"`, ausente, valor estranho e armazenamento
  que lança.
- `tests/motion-css.test.js`: nenhum CSS de `public/` anima ou transiciona propriedade fora de
  `transform`/`opacity`; durações só por token; `infinite` só nos seletores de laço permitidos.
- Testes existentes inalterados e verdes (regras, protocolo, `velha-ai.test.js` com a taxa de
  vitória dos níveis da 003, `match-ui.test.js`, `central-nav.test.js`, `app-version.test.js` com a
  versão nova).

E2E (fora do `npm test`, como na 005/006):

```bash
node tests/e2e/layout.mjs --only movimento
node tests/e2e/layout.mjs            # todas as suítes: garantias da 005/006 continuam (SC-007)
```

A suíte `movimento` sobe o host Node, abre o host e 2 jogadores (contextos separados) e confere:

1. **Catálogo (SC-001)**: cada momento de `MOMENTS` gera pelo menos um evento `juntaai:motion` (ou,
   nos laços/pressão, uma animação CSS `motion-*` em `document.getAnimations()`) no alvo do contrato.
2. **Limites (SC-002)**: `delay + duration` de cada evento ≤ teto da categoria; celebração fechada
   em ≤ 3 s.
3. **Reduzido (SC-003)**: repete o percurso com `reducedMotion: 'reduce'` e, depois, com
   `localStorage['juntaai.reduceMotion'] = '1'`: 0 eventos `juntaai:motion` e 0 animações em
   execução 50 ms depois de cada troca; o estado final de cada momento está visível (coluna
   "Reduzido" do catálogo).
4. **Toques (SC-004)**: toca "Criar sala" e, 60 ms depois, um jogo da grade: a seleção vale no
   primeiro toque e a transição termina; o `:active` aplica escala em ≤ 100 ms.
5. **Latência (SC-005)**: jogada no Jogo da Velha no jogador A → marca na casa do jogador B, de um
   espectador e do host em < 1 s.
6. **Layout (SC-007)**: em 320×640 e 568×320, amostra `scrollWidth ≤ clientWidth` em 0 %, 50 % e
   100 % das transições da central, do confete e do tremido; barras fixas e alvos ≥ 44 px intactos.
7. **Sem replay (SC-008)**: jogador B fica offline (`context.setOffline(true)`), A joga duas vezes,
   B volta: 0 eventos `turno-jogada`/`bingo-sorteio` no retorno, estado atual na tela; de novo com o
   primeiro estado após a volta atrasado 1,5 s (rede lenta); e com a página oculta e de volta
   (`visibilitychange` simulado).
8. **Quadros (indicativo de SC-006)**: com a CPU desacelerada 4×, média ≥ 55 quadros/s e nenhum
   intervalo > 100 ms durante: avançar/voltar na central, sorteio do Bingo, jogada e linha vencedora
   do Jogo da Velha.
9. **Amostras da biblioteca (US5)**: numa página servida, o teste importa `/js/motion.js`, cria
   elementos de teste e aplica cada movimento nomeado (deslocar 1 e 7 casas, cair 1 e 6 linhas,
   virar 1 e 8 peças, capturar, rolar dado, revelar, contar tempo); confere duração, sentido, que o
   estado final já está no DOM no início e que, reduzido, nada roda. Capturas em `tests/e2e/out/008-*`.

## Manual — app Android

1. **Atualização (FR-033)**: com a versão anterior instalada, nome e último jogo salvos, instale a
   3.4.0 **por cima**: nome, último jogo e tema continuam.
2. **Central (US1)**: Início → Criar → voltar (seta, gesto e botão "voltar" do Android) → Entrar →
   voltar: o sentido acompanha o caminho; tocar rápido durante a transição funciona no primeiro
   toque. Botões afundam ao toque; a grade entra em sequência; trocar o jogo selecionado destaca o
   novo sem mexer nos vizinhos. Em Entrar, radar → ajuda → lista trocam sem salto.
3. **Lobby (US4)**: com o host aberto, entre e saia com 3 aparelhos (e 2 quase juntos): nomes entram
   e saem suavemente, contador destaca a mudança, avisos sobem e somem. Desligue o Wi-Fi de um
   jogador por alguns segundos: status troca suave e, ao voltar, nada do que aconteceu é reanimado.
4. **Bingo (US2)**: sorteie números (bola salta no host e nos jogadores); marque e desmarque; com a
   cartela pronta, o BINGO! pulsa; confirme um BINGO!: celebração de até 3 s no vencedor (um toque
   só fecha; o toque seguinte já vale) e anúncio discreto nos demais e no painel do host (sem
   confete); peça um BINGO! errado: tremido + aviso.
5. **Jogo da Velha (US2)**: partida entre 2 aparelhos com um espectador: marcas surgem em todos;
   "Sua vez" destaca uma vez; vitória acende a linha em sequência e só o vencedor vê o mascote
   comemorando; revanche limpa o tabuleiro e mostra quem começa (invertido). Contra o computador:
   pontos de "pensando" até a jogada, que entra igual a uma humana. No host com "Mesas simultâneas"
   (4 mesas), só um destaque curto por cartão a cada jogada, painel fluido. Saia do app no meio de
   uma partida: quem fica vence por abandono com o motivo em texto, sem pulo do mascote.
6. **Reduzir animações (US3)**: abra **Aparência** no Início e ligue "Reduzir animações": repita 2 a 5
   — nada se move e tudo continua visível (mascote na pose certa, casas vencedoras destacadas, textos).
   Feche e abra o app: continua ligada. Desligue no app e ligue "Remover animações" nas configurações
   de acessibilidade do Android: o interruptor aparece ligado e bloqueado com a nota do aparelho.
7. **Jogador no navegador**: no `play.html` (sem o app), a mesma opção está em **Aparência** e vale na
   hora, sem perder a conexão.
8. **Paisagem baixa e 320 px**: transições, confete e tremido não criam rolagem horizontal nem cobrem
   a barra de ações.
9. **Tema (se a 007 já existir)**: troque Claro/Escuro durante uma celebração: confete e brilhos
   seguem as cores do tema novo.
10. **Quadros no aparelho de referência (SC-006)**: com o aparelho ligado por cabo e a depuração
    remota do Chrome (`chrome://inspect`) aberta na WebView do app, rode no console o mesmo medidor de
    intervalos de `requestAnimationFrame` da suíte `movimento` durante avançar/voltar na central,
    sorteio do Bingo, jogada e linha vencedora do Jogo da Velha: média ≥ 55 quadros/s e nenhum
    intervalo > 100 ms. Anote os números no `PENDENCIAS.md` junto da aprovação.

Repita 2 a 6 em **2 aparelhos reais** (e o 10 no aparelho de referência) (um deles o Android intermediário de referência, SC-006) e
registre a aprovação do dono — "parece vivo sem ficar lento nem cansativo" (SC-009) — no
`PENDENCIAS.md` (retorno da P19 sobre animações).
