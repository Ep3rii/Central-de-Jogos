# Research: Catálogo de jogos clássicos — etapa 1 (base de partidas + Jogo da Velha + computador)

Escopo deste ciclo (Clarifications, 2026-12-05): só a etapa 1. As decisões abaixo valem para os
próximos jogos de turnos, que reaproveitam a base.

## Decisão 1 — Onde fica a base de partidas

- **Decisão**: uma camada no núcleo, `public/core/match/`, que transforma um **módulo de regras de
  jogo de turnos** num plugin comum da central (contrato `game-plugin.md`). A central (`hub.js`)
  continua com "um jogo ativo por vez"; as várias mesas, a fila e o placar vivem dentro desse jogo.
- **Motivo**: princípio III (jogos como plugins) e menor risco: Bingo e protocolo atual não mudam;
  cada jogo novo escreve só as regras (estado, jogadas legais, resultado, visão por assento, IA).
- **Alternativas**: (a) mesas e partidas no `hub.js` — mistura sala com jogo e obriga mexer no Bingo;
  (b) cada jogo implementar suas mesas — duplicação em 9 jogos.

## Decisão 2 — Estado da mesa e determinismo

- **Decisão**: o estado de cada partida é um objeto serializável, alterado só por
  `applyMove(state, seat, move)`, que devolve um estado novo; todo sorteio usa o `random` injetado
  (`ctx.random`). O histórico de jogadas fica guardado por partida.
- **Motivo**: testes reproduzíveis (SC-002), revanche e reconexão triviais (o cliente sempre recebe
  o retrato completo), e futuras regras de repetição (Xadrez, Damas) precisam do histórico.

## Decisão 3 — Formar partidas: os três modos

- **Decisão**: um gerenciador de mesas com três modos (FR-010a), trocáveis entre rodadas:
  - **Mesas simultâneas**: sorteio de pares; ímpar → quem sobra escolhe assistir ou jogar contra o
    computador; rodada termina quando todas as mesas **pvp** terminam (mesas `cpu` e a `demo` não
    seguram a rodada; ao iniciar a próxima rodada, mesas `cpu` em andamento são encerradas como
    `aborted`, sem contar no placar) ou o host encerra; próxima rodada sorteia de novo com
    prioridade para quem ficou de fora ou jogou contra o computador.
  - **Escolha do host**: o host escolhe os dois assentos; uma mesa; demais assistem.
  - **Quem ganha fica**: uma mesa; fila visível; perdedor vai ao fim da fila; empate → os dois ao fim
    e entram os dois primeiros; quem entra na sala vai ao fim; computador não entra na fila.
- **Motivo**: são as regras fechadas na spec (US1, FR-007/007a/010a, edge cases).

## Decisão 4 — Conexão e prazos de reconexão

- **Decisão**: acrescentar ao contrato de plugin um gancho **opcional**
  `onPlayerStatus(player)` chamado pela central quando `connected` de um jogador muda. A base usa o
  gancho para iniciar/cancelar o prazo de 5 min (FR-009) com `ctx.setTimeout`; ao vencer, o
  adversário pode reivindicar a vitória (o jogo não decide sozinho). O relógio é injetável
  (`ctx.now`, novo membro opcional de `ctx`, padrão `Date.now`) para testes.
- **Motivo**: hoje o plugin só sabe de entrada/saída definitiva; sem o gancho a base teria de
  consultar `ctx.players()` em intervalos.
- **Alternativa**: varredura periódica de `ctx.players()` — desperdício e atraso.
- **Garantias do aviso**: a central chama `onPlayerStatus` só em transição real de `connected`
  (guarda o último valor notificado), nunca depois de `onPlayerLeave` e no máximo uma vez por
  transição — um único ponto no hub trata `attachPlayer`, o fim dos fluxos e `sweepStale`.
- **Interação com a remoção automática da central**: hoje `sweepStale` remove da sala quem fica
  desconectado mais de `REMOVE_AFTER.game` (5 min) com jogo ativo, o que dispararia `onPlayerLeave`
  junto com o fim do prazo. Decisão: acrescentar ao contrato de plugin o gancho opcional
  `holdsPlayer(id) → bool`. Enquanto ele devolver `true` (jogador sentado numa partida não
  terminada), a central não remove o jogador. A base devolve `true` até a partida terminar (vitória
  reivindicada, `nextInQueue`, `endRound`, desistência ou fim do jogo); depois a remoção normal volta
  a valer. Ao vencer o prazo de 5 min: pvp → o adversário pode reivindicar (`claimed`); cpu → a
  partida é encerrada sem resultado (`aborted`) automaticamente; queue → o host pode usar
  `nextInQueue`, e o adversário também pode reivindicar.
- **Placar fora da instância do jogo**: novo membro opcional `ctx.session` (objeto por `gameId`
  mantido pela central e preservado entre `endGame`/`startGame`), para o placar da sessão sobreviver
  a encerrar e reiniciar o jogo (FR-008).

## Decisão 5 — Computador (IA)

- **Decisão**: cada módulo de regras exporta `ai.choose(state, seat, level, random)` que devolve uma
  jogada legal; a base chama a IA de forma **assíncrona** (`ctx.setTimeout`, ~400–900 ms de "pensar"
  para parecer natural) e valida a jogada como a de um humano. A interface aceita retorno síncrono
  ou `Promise`, para jogos pesados (Xadrez) poderem usar busca em partes no futuro.
- **Jogo da Velha** (FR-010c): **difícil** = minimax completo (nunca perde); **médio** = escolhe ao
  acaso entre jogadas que **não perdem** (nunca perde, mas nem sempre vence pelo caminho mais curto);
  **fácil** = joga ao acaso, mas completa uma vitória imediata em 50% das vezes e nunca bloqueia de
  propósito — iniciantes vencem com frequência.
- **Coerência com FR-010c**: médio e difícil nunca perdem (verificado de forma exaustiva contra
  todas as linhas do adversário). Difícil × médio: todas as partidas terminam empatadas; com 0
  partidas decididas o critério de ≥ 70% é considerado atendido (registrado no teste). Médio × fácil:
  médio vence ≥ 70% das decididas em N = 200 partidas com semente fixa. Tempo: `ai.choose` ≤ 2 s
  incluindo o atraso artificial (máx. 900 ms) (SC-007).
- **Demonstração computador × computador** (FR-010d): uma mesa especial só na tela do host, um lance
  a cada ~1 s.

## Decisão 6 — Informação oculta e visão por assento

- **Decisão**: o módulo de regras define `viewFor(state, seat)`; `seat = null` é a visão pública
  (espectadores e host). A base monta a visão de cada destinatário a partir disso (FR-005, SC-005).
  O Jogo da Velha não tem informação oculta, mas o contrato já nasce preparado (Batalha Naval, Dominó).

## Decisão 7 — Interface comum de mesas no cliente

- **Decisão**: `public/js/match-ui.js` com componentes reutilizáveis para jogos de turnos: lista de
  mesas (host e espectador), "de quem é a vez", placar da sessão, fila, troca de mesa, revanche,
  convite para jogar contra o computador, reivindicar vitória, tela "Como jogar" (FR-010, a partir
  de `rules.howTo`), confirmação (`confirmDialog`) e seletor (`picker.js`). O cliente de cada jogo
  desenha só o tabuleiro.
- **Textos do P7 genéricos**: o "Jogar também" do host deixa de falar em "cartela" ("Você vai
  aparecer na lista de jogadores e jogar como todos."; "Quando o jogo começar, sua tela de jogo
  aparece aqui.").
- **Motivo**: 9 jogos de turnos vão repetir essas telas; identidade visual única (feature 004).

## Decisão 8 — Tamanho de toque (constituição, princípio II)

- **Decisão**: no Jogo da Velha (3×3) as casas têm folga para ≥ 44 px mesmo em 320 px, então a
  etapa 1 **não precisa** da exceção da spec. A exceção (selecionar e confirmar em casas < 44 px) será
  justificada no plano dos jogos de 8×8 em diante.

## Decisão 9 — Placar da sessão

- **Decisão**: placar por jogador e por jogo na memória da sala (FR-008): vitórias, derrotas e
  empates entre jogadores; "vs. computador" separado; demonstrações não contam. Some quando a sala
  fecha (sem persistência, como o resto da central).

## Decisão 10 — Desempenho

- **Decisão**: sem otimização especial: o host já monta um retrato por destinatário a cada mudança;
  com 8 jogadores em 4 mesas o estado do Jogo da Velha é minúsculo. Meta SC-008 (< 1 s) verificada
  em teste de carga simples (8 jogadores simulados) e no emulador.
