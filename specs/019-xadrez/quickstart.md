# Quickstart: validar o Xadrez

Roteiro para provar que a feature funciona. Regras e formatos: [contracts/](./contracts/) e
[data-model.md](./data-model.md); decisões e números: [research.md](./research.md).

## Pré-requisitos

- Node.js ≥ 20 (testes e host desktop); ≥ 24 e Android SDK só para gerar o APK.
- Para o E2E de layout: Playwright instalado fora do projeto, como nas features 005 e 006.
- Para a medição no aparelho: APK de depuração, cabo USB e o Chrome do computador (`chrome://inspect`).
- 2 celulares na mesma rede (um deles o aparelho host de referência).

## 1. Testes automáticos (`npm test`)

```bash
npm test
```

Esperado: todos passam, inclusive:

| Arquivo | Prova |
| --- | --- |
| `tests/xadrez-engine.test.js` | Cada item do SC-001 numa posição preparada: cravada, xeque, roque pequeno e grande (permitido e cada condição que proíbe), *en passant* no lance certo e fora dele, promoção nas 4 peças (com e sem captura), SAN em português. |
| `tests/xadrez-perft.test.js` | As 6 posições de referência conferem até profundidade 4 (SC-002), em < 30 s. |
| `tests/xadrez.test.js` | Mate, afogamento, 4 casos de material insuficiente, repetição 3 (reivindicada) e 5 (automática) com direitos de roque e *en passant* diferentes, 50 (reivindicada) e 75 (automática), mate no lance que completa os 75, mensagens de recusa, `legalMoves × applyMove`, `viewFor` (mapas só para quem está na vez), contagens 50/75, `howTo` com e sem relógio, textos acessíveis, `onTimeout`. |
| `tests/xadrez-ai.test.js` | Só lances legais; táticas (mate em 1 e 2, peça de graça, dama atacada, promoção); determinismo; orçamento; prazo de parede devolve lance legal; cancelamento; nunca reivindica nem propõe; partidas curtas terminam. |
| `tests/xadrez-match.test.js` | Três modos; cores sorteadas e invertidas na revanche; mesa contra o computador sem relógio e no placar `vsCpu`; demonstração fora do placar; proposta de empate só na vez, recusa implícita, bloqueio até novo lance, proibida contra o computador; reconexão com relógio correndo; 8 jogadores em 4 mesas com uma contra o difícil: ações humanas processadas com a busca em curso (SC-006). |
| `tests/match-clock.test.js` | Relógio na base com o jogo "Rápido" e relógio simulado: liga no 1º lance, troca, fim pelo timer, lance com tempo zerado recusado e partida encerrada, desconexão não pausa, revanche com o mesmo tempo, fim pelo host para o relógio; Jogo da Velha sem `clock` na visão. |
| `tests/match-cpu.test.js` | `limitMs` por nível, `opts` repassados, cancelamento chama `cancel()`; jogos sem `limitMs` continuam com 2 s. |
| `tests/xadrez-selection.test.js` | Máquina de seleção, promoção, `needsConfirm` (43 → sim, 44 → não), orientação por assento. |
| `tests/xadrez-theme.test.js` | Contrastes dos tokens de tabuleiro (≥ 3:1 peças/casas, ≥ 4,5:1 textos) e nenhuma cor literal no jogo. |
| `tests/match-ui.test.js`, `tests/catalog-meta.test.js` | `formatClock`, `texts.outcome` (e o texto do Jogo da Velha inalterado); Xadrez no catálogo com cor que respeita os vizinhos. |

## 2. Séries entre os níveis (antes do release e a cada mudança na IA)

```bash
node --test tests/xadrez-series.mjs
```

Esperado (SC-005, SC-012; research, Decisão 13): médio × fácil (N = 60), difícil × médio (N = 40) e
difícil × fácil (N = 20) com o mais forte vencendo ≥ 70% das decididas e ≥ 10 decididas por série;
fácil × fácil com vitórias dos dois lados; nenhuma partida chega ao limite de segurança de 1 200
meios-lances (todas terminam pelas regras); maior tempo de
`choose` no computador de desenvolvimento ≤ 50 ms (fácil), ≤ 250 ms (médio), ≤ 1 100 ms (difícil).
Anotar vitórias, empates e tempos na linha do Histórico do `PENDENCIAS.md`.

## 3. Tempo no aparelho host de referência (SC-004)

1. Instalar o APK de depuração no celular de referência e abrir o app (criar uma sala de Xadrez).
2. No computador, `chrome://inspect` → inspecionar a WebView do app.
3. No console: `const m = await import('/core/games/xadrez-ai.js'); await m.benchmark();`
4. Esperado: maior tempo fácil e médio ≤ 1 100 ms; difícil ≤ 4 100 ms. Anotar o modelo do aparelho e
   os números no Histórico do `PENDENCIAS.md`.
5. Abrir a demonstração difícil × difícil e acompanhar 40 lances: nenhum lance demora mais de ~5 s.

## 4. Host desktop (fumaça)

```bash
npm start
```

Abrir o endereço mostrado em dois navegadores (um como host, um como jogador), iniciar Xadrez com
"5 min", jogar alguns lances e conferir que os relógios andam e trocam; jogar contra o computador
difícil no outro navegador e conferir que lances de outra mesa continuam aparecendo na hora.

## 5. E2E de layout (fora do `npm test`)

```bash
node tests/e2e/layout.mjs
```

Esperado (SC-009, SC-010, SC-011): em 320×568, 360×740, 568×320, 740×360 e tablet — tabuleiro
inteiro, sem rolagem horizontal, controles fora do tabuleiro ≥ 44 px; em 320×568 um toque em peça e
destino mostra a prévia e nada é enviado antes de "Confirmar"; promoção com 4 botões ≥ 44 px; com
`reducedMotion: 'reduce'`, nenhuma animação depois de um lance (`document.getAnimations()` vazio);
capturas nos dois temas (se a 007 existir).

## 6. Validação do dono em 2 aparelhos reais (SC-013)

Com a versão 3.x.0 instalada por cima da anterior nos dois celulares:

0. **Primeiro lance** (SC-008): uma pessoa que sabe jogar xadrez, mas nunca usou a central, entra pelo
   lobby e faz o primeiro lance em menos de 1 min, sem ajuda.
1. **Sem relógio**: partida completa entre os dois celulares passando por roque, *en passant* e
   promoção (escolhendo a peça); conferir o lance no outro aparelho e na tela do host em < 1 s, último
   lance destacado, xeque avisado, lista de lances e capturadas.
2. **Empates e desistência**: propor empate e recusar; propor de novo antes de jogar (recusado);
   aceitar; desistir com confirmação; repetir a posição 3 vezes e reivindicar.
3. **Relógio de 5 min**: relógios andando e trocando; destaque nos 30 s e décimos nos 10 s; sair do app
   num aparelho (desconexão) e ver o tempo dele continuar; voltar e continuar.
4. **Computador**: uma partida em cada nível; o difícil responde em até ~5 s; desistir e reivindicar
   funcionam; não há "Propor empate".
5. **Revanche**: cores invertidas e o mesmo relógio.
6. **Leitura**: tabuleiro legível em 320 px e nos dois temas (se a 007 existir), com "reduzir
   movimento" ligado e desligado.

Problemas encontrados vão para o `PENDENCIAS.md` antes de marcar a P9 como concluída.
