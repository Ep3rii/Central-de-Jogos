# Research: Resta Um

As decisões do dono vêm da [spec 003](../003-jogos-classicos/spec.md) (Clarifications, US5, FR-008,
FR-009, FR-010b, FR-017) e estão citadas na [spec](./spec.md). Abaixo, as decisões técnicas deste
plano. Não restam itens "NEEDS CLARIFICATION".

## Decisão 1 — Base de quebra-cabeças separada da base de turnos

- **Decisão**: criar `public/core/match/puzzle-game.js` com `createPuzzleGame(rules, meta)`, que
  transforma um **módulo de regras de quebra-cabeça** ([contracts/puzzle-rules.md](./contracts/puzzle-rules.md))
  num plugin comum da central (contrato `specs/001-central-jogos-bingo/contracts/game-plugin.md`).
  A base cuida de: modos corrida e livre, um tabuleiro por jogador guardado no host, desfazer,
  contagem, relógio, tempo-limite, participantes, espectadores, reconexão, visão por destinatário,
  eventos e placar de corridas. O jogo escreve só as regras do tabuleiro.
- **Motivo**: princípio III e reaproveitamento pelo Sudoku (016), que a spec dele descreve com o
  mesmo jeito de jogar na sala. Quebra-cabeças não têm vez, mesas, revanche, fila nem computador.
- **Alternativas**: (a) usar a base de turnos com mesas de 1 assento — arrastaria vez, revanche,
  modos de mesas e computador que não se aplicam (003 › FR-010a e FR-010c não valem aqui);
  (b) tudo dentro de `resta-um.js` — o Sudoku duplicaria corrida, livre, relógio e placar.
- **Ordem de entrega**: o Resta Um é o **dono** desta base e vem antes do Sudoku (016), que depende
  dele (`specs/ROADMAP-007-019.md`); se a ordem mudar, quem chegar primeiro implementa exatamente
  estes contratos. Diferenças do Sudoku (níveis, sorteio do desafio, entrada no
  meio da corrida) entram como campos **opcionais** do contrato, sem mudar o comportamento descrito
  aqui (ex.: `rules.lateJoin = 'spectate'` é o padrão do Resta Um, FR-016).

## Decisão 2 — Representação do tabuleiro e das jogadas

- **Decisão**: grade 7×7 em lista de 49 posições, índice `i = linha × 7 + coluna`. Posições fora da
  cruz (as 4 quinas 2×2) valem `null`; casas válidas valem `1` (peça) ou `0` (vazia). O centro é o
  índice 24. Jogada = `{ from, to }`; a peça pulada é a do meio (`(from + to) / 2`). Estado do
  tabuleiro: `{ cells, moves: [{from, over, to}] }`.
- **Motivo**: coordenadas simples para o cliente desenhar a grade (CSS grid 7×7) e para testar;
  a lista de jogadas permite desfazer sem guardar cópias e conta o número de jogadas (FR-008).
- **Alternativas**: lista de 33 casas com mapa de vizinhança — menos legível no cliente e nos testes;
  bits num inteiro — otimização desnecessária para 33 casas.

## Decisão 3 — Desfazer

- **Decisão**: `rules.undo(state)` devolve o estado anterior desfazendo a última jogada (devolve a
  peça pulada e a peça que pulou). Permitido enquanto o tabuleiro não estiver encerrado (FR-005),
  ilimitado também na corrida (o tempo não para). Recusado depois de encerrar ou depois do fim da
  corrida ("O resultado já foi registrado.").
- **Motivo**: decisão do dono (003 › FR-017: opção de desfazer) e Assumptions da spec.
- **Alternativa**: pilha de estados inteiros na base — funciona, mas a lista de jogadas já é o
  histórico e é menor.

## Decisão 4 — Situação do tabuleiro e encerramento

- **Decisão**: `rules.status(state)` devolve `'playing'` (há pulo possível), `'stuck'` (nenhum pulo;
  inclui uma peça fora do centro) ou `'perfect'` (uma peça, no centro). A base encerra sozinha em
  `'perfect'` (FR-006). Em `'stuck'` o jogador escolhe Desfazer ou Encerrar. Encerrar antes disso é
  permitido com confirmação no cliente (FR-007). O resultado congela peças, perfeito, tempo e
  número de jogadas (FR-008). `completed` é decidido pela base no instante do encerramento:
  `true` se `rules.status(state)` é `'stuck'` ou `'perfect'`; na corrida, encerrar em `'playing'`
  é **desistir** (`completed: false`, faixa 3); no livre, encerrar em `'playing'` dá
  `completed: true` (sem classificação). No fim da corrida, `'stuck'` conta como concluído.
- **Motivo**: FR-006/FR-007/FR-013 e 003 › FR-017 ("sem movimentos possíveis, o jogador escolhe
  entre desfazer e encerrar"). Se encerrar cedo valesse como concluído, um jogador com muitas peças
  passaria à frente de quem ainda joga com poucas só por tocar "Encerrar" antes do fim do tempo.
- **Alternativa**: tirar o botão Encerrar da corrida até `'stuck'` — rejeitada porque o jogador
  perderia a opção de parar (ex.: precisa sair); "Desistir" mantém a opção sem brecha.

## Decisão 5 — Relógio, contagem e tempo-limite

- **Decisão**: o host mede tudo com `ctx.now()`. Ao iniciar a corrida, a base guarda
  `countdownEndsAt = now + 3000` e agenda com `ctx.setTimeout` a liberação (fase `racing`,
  `startedAt = countdownEndsAt`) e, com limite, o fim (`endsAt = startedAt + limite`). O tempo de um
  jogador é `finishedAt − startedAt` (ou até o fim da corrida, para "não concluiu"). A visão leva
  `serverNow`, `startedAt`, `endsAt` e `countdownEndsAt`; o cliente calcula o deslocamento
  `serverNow − Date.now()` ao receber cada estado e conta o relógio localmente, sem mensagens por
  segundo.
- **Motivo**: FR-011 (tempo medido pelo host; a diferença de rede não muda a classificação),
  SC-001 (sem tráfego desnecessário) e testes com relógio simulado (`new Hub({ now })`).
- **Alternativas**: o host enviar o relógio a cada segundo — tráfego e redesenho constantes para 8+
  aparelhos; o cliente medir o próprio tempo — fere o princípio I.
- **Jogadas durante a contagem**: recusadas ("Espere a contagem terminar.").
- **Prazos conferidos sem depender do timer**: a base compara `ctx.now()` com `countdownEndsAt` e
  `endsAt` no início de toda ação e de toda visão e faz a transição ali se o prazo passou; os
  `ctx.setTimeout` (timers reais do host) só disparam a mesma transição quando ninguém age. Os
  testes avançam o relógio simulado de `new Hub({ now })` e, quando precisam do disparo sem ação,
  usam `t.mock.timers` do `node:test` (já usado em `tests/host-player.test.js`), sem esperar tempo
  real.
- **Encerrar na contagem**: `endRace` em `countdown` cancela a corrida sem resultado (`race: null`),
  porque ainda não há tempo nem jogadas; evita tempos negativos.

## Decisão 6 — Classificação da corrida (FR-013)

- **Decisão**: função pura `rankRace(entries)` em `public/core/match/race.js`. Três faixas:
  (1) concluídos com vitória perfeita, por menor tempo; (2) demais concluídos, por menos peças e
  depois menor tempo; (3) "não concluiu", por menos peças e depois por quem chegou primeiro à
  situação final (`lastChangeMs`, tempo desde o início até a última jogada ou desfazer que deixou o
  tabuleiro como estava no fim). Comparação lexicográfica por chave; chave igual divide a posição
  (ranking de competição: 1, 1, 3). O módulo de regras fornece a chave de cada faixa
  (`rules.rankKey(result)`), para o Sudoku usar critérios próprios.
- **Ao vivo**: na corrida em andamento, a mesma função ordena quem ainda joga na faixa 3 com o
  estado atual (posição provisória); os concluídos já aparecem nas faixas 1 e 2.
- **Motivo**: FR-013, SC-003 (mesma ordem em todos os aparelhos: calculada uma vez, no host).
- **Desconectado**: participa com o tabuleiro como estava; se a corrida acaba antes de ele voltar,
  fica na faixa 3 ("não concluiu"), como os demais (FR-019).

## Decisão 7 — Participantes, chegada no meio e saída

- **Decisão**: participantes = jogadores **conectados** no instante em que a corrida é iniciada
  (`startRace` ou início do jogo no modo corrida), incluindo o host com "Jogar também" (ele aparece
  como jogador na central). Quem entra depois (ou estava desconectado no início) é **espectador**:
  vê o ranking ao vivo e o mascote "esperando", e entra na próxima corrida (FR-016). Quem sai ou é
  removido (`onPlayerLeave`) sai do ranking com aviso "X saiu da sala" e não conta no placar
  (FR-020); se era o último ainda jogando, a corrida termina.
- **Corrida sem participantes**: `startRace` recusado com "Nenhum jogador conectado para a corrida."
  (como os outros jogos ao iniciar abaixo do mínimo). Iniciar o jogo em modo corrida sem ninguém
  conectado: `create` lança o mesmo `GameError` e o jogo não começa (o `hub.startGame` não guarda o
  jogo quando `create` falha).
- **Livre**: ao entrar no modo (início do jogo ou `setMode`), todo jogador da sala recebe um
  tabuleiro, conectado ou não (quem está fora no momento encontra o tabuleiro ao voltar; o hub só
  chama `onPlayerJoin` para quem entra pela primeira vez, não na reconexão). Quem entra depois
  recebe em `onPlayerJoin`; jogador do livre sem tabuleiro ganha um na primeira visão ou ação.

## Decisão 8 — Reconexão e retenção na sala

- **Decisão**: o tabuleiro fica no host, ligado ao id público do jogador. **Corrida**:
  `holdsPlayer(id)` devolve `true` enquanto a corrida estiver em `countdown`/`racing` e o jogador for
  participante, então a central não o remove por inatividade (`REMOVE_AFTER.game`); o tempo continua
  contando; `onPlayerStatus` marca "sem conexão" no ranking. Ao voltar, a visão traz o mesmo
  tabuleiro. **Livre**: `holdsPlayer` devolve `false`; a remoção normal de 5 min da central vale e,
  se o jogador for removido, o tabuleiro é descartado e quem voltar começa um novo (Edge Cases).
- **Corrida sem limite com jogador que não volta**: ele segue retido até o host tocar "Encerrar
  corrida"; o painel mostra "sem conexão" para o host decidir. Registrado como comportamento
  esperado (FR-019: mantido na sala até a corrida terminar).
- **Motivo**: FR-019 e Edge Cases; reaproveita os ganchos opcionais da 003 sem mudar o `hub.js`.

## Decisão 9 — Placar de corridas

- **Decisão**: `ctx.session.races = { rows: {id: {id, name, played, wins, best, perfect}}, order }`,
  gravado por `race.js` só quando uma corrida termina com resultado (todos concluíram, tempo acabou
  ou o host encerrou a corrida). `played` +1 para cada participante presente no fim (incluindo "não
  concluiu"); `wins` +1 para quem divide o 1º lugar; `best` = menor número de peças entre os
  resultados concluídos e não concluídos (perfeito conta como 1 peça com marca); `perfect` +1 por
  vitória perfeita. O modo livre não grava nada. `endGame` no meio da corrida não grava (FR-021).
- **Motivo**: FR-022, 003 › FR-008; `ctx.session` já é preservado entre `endGame`/`startGame`.
- **Alternativa**: reaproveitar `scoreboard.js` da base de turnos (V/D/E) — não representa
  colocações nem peças restantes.

## Decisão 10 — Cores e tema (spec 007)

- **Decisão**: o cliente usa só variáveis CSS. Hoje: `--card`/`--card-2` (fundo do tabuleiro),
  `--text` (peça), `--line` (anel da casa vazia), `--accent` (contorno da peça selecionada),
  `--highlight` (marca de destino), `--ok`/`--danger` (resultado). Se a 007 já existir, os mesmos
  papéis passam aos tokens dela (incluindo "cores de peças"), sem cor fixa no `style.css`.
  Distinção sem cor (FR-027): peça = disco cheio; casa vazia = anel; selecionada = contorno grosso;
  destino = ponto central + borda tracejada.
- **Contraste** (SC-007): peça e anel ≥ 3:1 sobre o fundo do tabuleiro em cada tema disponível,
  conferido pelo E2E.

## Decisão 11 — Animações (spec 008)

- **Decisão**: se a 008 já existir, o cliente usa os movimentos nomeados dela: "selecionar" (peça),
  "deslocar peça" (pulo), "capturar" (peça pulada sai), "recusar" (tremido no pulo inválido),
  "contar tempo" (3-2-1) e "comemorar" (perfeito, 1º lugar), dentro dos limites dela (jogo ≤ 600 ms,
  celebração ≤ 3 s, sem fila, sem animar o passado ao reconectar). Se não existir, `@keyframes`
  próprios só em `transform`/`opacity`, dentro de `@media (prefers-reduced-motion: no-preference)`
  (regra da 006), pulo ≈ 200 ms, saída da peça ≈ 200 ms. Com reduzir movimento, troca direta de
  estado.
- **Gatilho**: evento `jumped` (`ctx.emit` só para o dono do tabuleiro) com `{from, over, to}`;
  o desenho final é sempre o da visão (o evento só decora).

## Decisão 12 — Sem adversário computador

- **Decisão**: não há IA nem níveis; o Resta Um não usa `ai`, mesas nem demonstração (003 ›
  FR-010c vale só para jogos de duas pessoas). Também não há solucionador em execução (Out of Scope).
- **Sequência de teste**: a vitória perfeita do SC-002 é verificada por uma sequência fixa de 31
  pulos guardada em `tests/resta-um-fixtures.js`, obtida uma vez durante a implementação (à mão ou
  por um script descartável fora do repositório) e validada pelo próprio teste com as regras.

## Decisão 13 — Opções no início e controles do host

- **Decisão**: `meta.options` com `mode` (`race` padrão | `free`) e `limit` (`'3'`, `'5'` padrão,
  `'10'`, `'0'` = sem limite, em minutos), pelo formulário de opções já existente em `host.js`
  (`pickerField`). Os valores do `limit` são **texto**: o formulário do host envia `el.value` (texto)
  para opções `select` e `normalizeOptions` compara com `===`; com valores numéricos, toda escolha
  cairia no padrão. A base converte com `Number(options.limit)`; a ação `startRace {limit}` aceita
  número ou texto e recusa valores fora da lista ("Tempo-limite inválido."). Depois, ações de host `setMode`, `startRace {limit}` e `endRace`
  ([contracts/puzzle-protocol.md](./contracts/puzzle-protocol.md)), com `confirmDialog` no cliente
  quando há tabuleiros em andamento.
- **Motivo**: FR-010/FR-011 sem mexer na central.

## Decisão 14 — Tamanho de toque e layout

- **Decisão**: a grade usa `width: min(100%, altura disponível)` com `aspect-ratio: 1`; cada casa é
  um botão que preenche a célula inteira (sem `gap` tocável morto; o espaçamento visual fica dentro
  do botão). Em paisagem baixa (`@media (orientation: landscape) and (max-height: 500px)`), tabuleiro
  à esquerda e coluna com contador, relógio, Desfazer e Encerrar à direita. Alturas com
  `--topbar-h`, `--bottombar-h` e `--ingame-chrome-h` (contrato de layout da 005).
- **Motivo**: FR-025, FR-026, SC-005; exceção de 44 px justificada no plano.

## Decisão 15 — Desempenho

- **Decisão**: sem otimização especial. Cada pulo chama `ctx.update()`; a central monta um retrato
  por destinatário; o retrato de um jogador tem o próprio tabuleiro (49 posições) e, no fim, a
  classificação. Meta SC-001 verificada com 8 jogadores simulados (`puzzle-load.test.js`) e no
  emulador.

## Decisão 16 — Catálogo

- **Decisão**: `meta = { id: 'resta-um', name: 'Resta Um', icon: '🟠' (reserva sem arte),
  playersLabel: 'Cada um no seu celular, em corrida ou no seu ritmo', shortDescription: 'Pule as
  peças e deixe só uma, no centro do tabuleiro.', color: 'orange' (tabela de cores do catálogo em
  `specs/ROADMAP-007-019.md`: vizinhos Damas `cream`, Batalha Naval `sun`, Sudoku `mint`; antes a proposta era 'mint' se viesse logo após o Jogo da
  Velha) }`. O teste existente `catalog-meta.test.js` confere tamanho, frase única e cor dos vizinhos.
