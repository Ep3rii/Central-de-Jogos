# Contrato: extensões opcionais da base de partidas usadas pelo Xadrez

Acréscimos **opcionais e retrocompatíveis** a `public/core/match/turn-game.js`, `public/core/match/cpu.js`
e `public/js/match-ui.js`. Um módulo de regras que não declara o membro novo funciona exatamente como
hoje (Bingo, Jogo da Velha e os demais jogos têm testes de regressão). Na implementação, estes itens
são documentados também em [turn-rules](../../003-jogos-classicos/contracts/turn-rules.md) e
[match-protocol](../../003-jogos-classicos/contracts/match-protocol.md).

## 1. Relógio (`rules.clock`)

```js
rules.clock = {
  initialMs(options) {},        // 0 = sem relógio nesta sessão de jogo; > 0 = tempo de cada assento
  onTimeout(state, seat) {},    // resultado quando o tempo de `seat` zera (puro)
};
```

- **Onde vale**: mesas `pvp` com `initialMs(options) > 0`. Mesas `cpu` e `demo` nunca têm relógio.
- **Início**: o relógio liga depois do **primeiro lance aceito** da partida (corre o do assento da
  vez a partir daí). Antes disso, `running: null`.
- **Troca**: a cada lance aceito, desconta o tempo de quem jogou (`now − since`) e liga o do próximo.
- **Conferência**: toda ação de jogador numa mesa com relógio (`move`, `offerDraw`, `answerDraw`)
  confere o tempo do autor **antes** de validar; se zerou, a partida termina com
  `rules.clock.onTimeout(state, seat)` e a ação é recusada com "Seu tempo acabou.". `resign` continua
  aceito se o tempo ainda não zerou.
- **Timer**: `ctx.setTimeout` para o instante previsto do fim de quem está correndo; ao disparar,
  recalcula com `ctx.now()` e encerra se zerou (senão, reagenda). Cancelado a cada troca, no fim, em
  `endRound`, em `dispose` e quando a mesa sai da sessão.
- **Desconexão**: o relógio não pausa; o fim por tempo pode acontecer antes do prazo de 5 min. A
  reivindicação por ausência (`claimWin`) continua valendo depois dos 5 min se o tempo ainda não zerou.
- **Fim**: qualquer `finish` para o relógio (`running: null`).
- **Revanche**: nova partida com o mesmo `initialMs`.
- **Visão da mesa**: `clock: {initialMs, remaining: [a, b], running, at}` (`remaining` descontado até
  `at = ctx.now()` no momento em que a visão é montada). Ausente quando a mesa não tem relógio.
- **Eventos**: `finished` com `outcome.detail.cause = 'tempo' | 'tempoSemMate'` (como qualquer fim).

## 2. Tempo do computador por nível (`rules.ai.limitMs`) e opções de `choose`

```js
rules.ai.limitMs = (level) => 2000;     // opcional; padrão 2000 (CPU_LIMIT_MS) para todos os níveis
rules.ai.choose(state, seat, level, random, opts);   // opts opcional: {timeLimitMs, signal}
```

- `cpu.js` usa `limitMs(level)` no lugar do limite fixo de 2 s: depois do atraso natural (400–900 ms;
  a demonstração mantém o passo fixo de ~1 s), espera a resposta até completar o limite; se ela não
  vier, faz a jogada legal sorteada de hoje (rede de segurança que os testes exigem nunca acontecer no
  Xadrez).
- `opts.timeLimitMs = limite − atraso − 300 ms` (margem para aplicar e transmitir o lance); jogos que
  ignoram o 5º argumento continuam iguais.
- `opts.signal`: objeto `{aborted: boolean}` (sem depender de `AbortController`) que a base marca ao
  cancelar o lance agendado (fim da partida, encerramento, saída, revanche, `cancelAll`); se a
  resposta tiver `cancel()`, a base também a chama. Depois de cancelada, uma resposta que chegue é
  ignorada (como hoje).

## 3. Proposta de empate (`rules.drawOffer`)

**Fonte canônica**: [013-damas › contracts/draw-offer.md](../../013-damas/contracts/draw-offer.md). O
Xadrez **não muda nada** nesse contrato: só declara `rules.drawOffer = true`. Se a 013 já estiver na
`main`, reaproveita a extensão; se não, o Xadrez a traz **idêntica** (mesmos nomes, mensagens, campos,
eventos e testes) e a 013 a reaproveita depois. Resumo, para conferência:

- Ações `offerDraw {table}` e `answerDraw {table, accept}`; só jogador sentado em mesa `pvp`.
- `offerDraw` só na vez de quem propõe (a 013 já exige isso, o que atende à FR-017 do Xadrez).
- Campos na Partida e na visão da mesa (só com `rules.drawOffer`): `drawOffer = null | {seat}` e
  `drawBlocked = [seat, …]`; eventos `drawOffer` (para o adversário) e `drawDeclined` (para quem
  propôs).
- Recusa implícita quando o adversário faz um lance; o próprio lance tira o assento de `drawBlocked`;
  limpeza no fim, em `startMatch` (revanche) e em `dispose`; o pedido sobrevive à reconexão.
- Mensagens (exatas da 013): "Este jogo não tem proposta de empate.", "Contra o computador não há
  proposta de empate.", "Você só pode propor empate na sua vez.", "Já há um pedido de empate em
  aberto.", "Seu pedido foi recusado; faça um lance antes de propor de novo.", "Não há pedido de
  empate.", "Aguarde a resposta do adversário.".
- Aceite → `finish(table, {winner: null, reason: 'draw', detail: {cause: 'acordo'}})`.
- Interface comum em `match-ui.js`: `drawOfferUi(table, mySeat)` puro (`hidden`, `can-offer`,
  `blocked`, `waiting`, `incoming`, `spectator`), botões ≥ 44 px, `haptic()` ao receber o pedido.

## 4. Texto do resultado (`texts.outcome`)

```js
createMatchUI(root, api, { createBoard, texts: { outcome(table, mySeat) { return 'Xeque-mate! Você venceu.' /* ou null */ } } });
```

O gancho é lido dentro da função pura já exportada `outcomeText(table, mySeat, texts)` de
`public/js/match-ui.js` (013 › research, Decisão 15): se `texts.outcome` existir e devolver texto, ele
substitui o texto padrão em todos os lugares que já usam `outcomeText` (cartão da mesa, lista de mesas
do host, demonstração); `null`/ausente → texto padrão de hoje (regressão do Jogo da Velha). Mesmo
contrato da 013; trazido pelo Xadrez se ela não chegou antes.

## 5. Relógios no `match-ui.js`

- Quando a visão da mesa traz `clock`, cada linha de assento mostra o tempo (`formatClock(ms)` puro e
  exportado: `"5:00"`, `"0:42"`, `"9,4"` nos últimos 10 s; nunca negativo).
- O cliente guarda o instante local em que recebeu a visão e desconta localmente só o relógio
  `running`; atualiza a cada 1 s (100 ms nos 10 s finais); para quando `running` é `null`.
- Últimos 30 s: classe `.clock-low` com ícone de alerta e texto "Pouco tempo" (não só cor), anunciado
  uma vez a leitores de tela; o relógio que corre tem moldura (não só cor).
- Elementos com `role="timer"` e rótulo completo; alvo não tocável (só leitura).
