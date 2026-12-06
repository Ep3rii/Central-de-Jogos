# Research: Xadrez

Decisões técnicas da etapa "Xadrez" da [spec 003](../003-jogos-classicos/spec.md). As decisões da base
de partidas ([003 › research](../003-jogos-classicos/research.md), Decisões 1 a 10) continuam valendo e
não são repetidas aqui. Quando uma decisão depende de uma feature irmã que pode chegar antes (007,
008, 013), as duas situações estão descritas.

## Decisão 1 — Identificador, arquivos e registro

- **Decisão**: id `xadrez`. Núcleo em três arquivos: `public/core/games/xadrez-engine.js` (motor),
  `public/core/games/xadrez-ai.js` (computador) e `public/core/games/xadrez.js` (contrato de regras,
  `meta`, `create`), só o último registrado em `public/core/games/index.js`, **por último** na lista
  (ordem de registro = ordem de lançamento; o Xadrez é o último da 003). Cliente em
  `public/games/xadrez/` (`client.js`, `selection.js`, `pieces.js`, `style.css`, `icon.svg`).
- **Motivo**: id curto que passa na regra `^[a-z0-9-]+$`; o motor separado é testado sozinho
  (perft) e usado pela busca sem importação circular, como nas Damas (013).
- **Alternativas**: um arquivo só (passaria de 2 000 linhas, difícil de revisar); `chess` (a interface
  e os ids dos outros jogos são em português).

## Decisão 2 — Estado da partida (formato serializável)

- **Decisão**: o estado guardado na Mesa é um objeto simples e imutável (detalhes em
  [data-model.md](./data-model.md)): `board` (texto de 64 caracteres, índice `fileira × 8 + coluna`,
  a1 = 0, h8 = 63; letras no padrão FEN, maiúsculas brancas, minúsculas pretas, `.` vazia), `turn`
  (assento da vez; **assento 0 = Brancas**, `seatLabels: ['Brancas', 'Pretas']`), `castling`
  (subconjunto de `"KQkq"`), `ep` (casa-alvo do avanço duplo do último lance, ou `null`), `halfmove`
  (meios-lances sem captura nem movimento de peão), `fullmove`, `reps` (chaves das posições desde o
  último lance irreversível, incluindo a atual), `log` (lances feitos: origem, destino, SAN),
  `last`, `captured`, `inCheck` e `result` (fim decidido pelas regras, ou `null`).
- **Motivo**: o mesmo estilo do Jogo da Velha e do Quatro em Linha (estado pequeno, legível em teste,
  sem classes). `reps` só guarda o que pode se repetir (um lance irreversível zera a lista), então tem
  no máximo 151 itens (o 75º lance encerra antes). O sorteio de cores é o sorteio de assentos que a
  base já faz (FR-006); a revanche troca os jogadores de assento (003, FR-007a).
- **Alternativas**: guardar o FEN como texto único (exige reanalisar a cada leitura e não guarda o
  histórico de repetição); guardar o estado interno 0x88 (não serializa bem e expõe detalhes do motor
  na visão).

## Decisão 3 — Motor interno

- **Decisão**: tabuleiro **0x88** (`Int8Array(128)`) dentro do motor, com geração de lances
  pseudolegais por peça, `make`/`unmake` com pilha de desfazer e teste de ataque à casa do rei depois
  de `make` para filtrar os legais (cobre cravadas, xeque descoberto e o *en passant* que expõe o rei
  na fileira). Roque gerado só quando o direito existe, as casas entre rei e torre estão vazias e nem a
  casa do rei, nem a de passagem, nem a de chegada estão atacadas. Promoção gera 4 lances (dama, torre,
  bispo, cavalo). Conversão de/para o estado serializável (Decisão 2) e de/para FEN (`positionFrom`,
  `toFen`, usados só nos testes e na IA). **Zobrist** de 52 bits (duas metades de 26 bits, números da
  tabela gerados por um gerador próprio com semente fixa, exatos em `Number`) para a IA.
- **Motivo**: 0x88 detecta saída do tabuleiro com um `& 0x88` e é simples de revisar; "fazer e
  conferir" é o jeito mais seguro de acertar todas as legalidades de uma vez, e o perft (Decisão 14)
  prova o resultado; 52 bits cabem em `Number` sem `BigInt` (que é lento).
- **Alternativas**: bitboards (rápidos, mas 64 bits exigem `BigInt` ou pares de 32 bits — código mais
  difícil para ganho que a spec não exige); legalidade por "pinos" pré-calculados (mais rápida, mais
  sujeita a erro).

## Decisão 4 — Lance, protocolo e ordem de validação

- **Decisão**: lance `{from: 'e2', to: 'e4'}`; promoção com `promo: 'dama' | 'torre' | 'bispo' |
  'cavalo'` (obrigatório quando um peão chega à última fileira; proibido nos demais); roque como
  movimento do rei de duas casas (`{from: 'e1', to: 'g1'}`). Reivindicação de empate como lance
  especial: `{claim: 'repeticao' | 'cinquenta'}` (Decisão 7). `applyMove` confere, nesta ordem:
  partida terminada; formato ("Lance inválido."); casa de origem com peça do jogador ("Escolha uma
  peça sua."); destino entre os pseudolegais da peça ("Essa peça não pode ir para essa casa.");
  segurança do rei ("Seu rei está em xeque." se o rei já estava em xeque; senão "Esse lance deixa o seu
  rei em xeque."); promoção ("Escolha a peça da promoção." / "Só um peão na última fileira é
  promovido."). Devolve estado novo; nunca muda o recebido. A vez é conferida antes pela base ("Não é a
  sua vez."), e o relógio antes de tudo (Decisão 9).
- **Motivo**: FR-007 a FR-011 e FR-031; as mensagens dos cenários 3 e 4 da US1; casas em texto deixam
  o protocolo legível e iguais às usadas na notação e no leitor de tela.
- **Alternativas**: índices numéricos (menos legíveis em log e teste); notação SAN como lance (exige
  desambiguação no cliente e analisar texto no host).

## Decisão 5 — Destinos legais e recusados na visão

- **Decisão**: na visão do assento da vez, `legal` (mapa origem → destinos legais) e `blocked` (mapa
  origem → destinos pseudolegais recusados por deixar o rei em xeque, mais os destinos de roque do rei
  — duas casas — quando o direito existe e as casas entre rei e torre estão livres, mas o rei está em
  xeque ou passa ou chega a uma casa atacada). O cliente destaca só `legal`; ao tocar uma casa de
  `blocked`, mostra na hora a mensagem local, sem enviar ("Não é possível rocar agora." para o roque;
  senão "Seu rei está em xeque." com `inCheck` e "Esse lance deixa o seu rei em xeque." sem ele); ao
  tocar uma peça sem destinos legais, avisa "Esta peça não tem lance agora." (FR-026). Espectadores,
  host e o adversário não recebem esses mapas.
- **Motivo**: o cliente não reimplementa regra (mesma escolha das Damas) e as mensagens de xeque e
  cravada aparecem sem ida e volta; o host continua validando todo lance recebido.
- **Alternativas**: importar o motor no cliente (o cliente pode carregar `public/core/`, mas duplicaria
  a decisão e abriria divergência de versões entre aparelhos com cache); só `legal` (perderia as
  mensagens de xeque e cravada, cenários 3 e 4).

## Decisão 6 — Fim de partida, ordem de avaliação e contagens

- **Decisão**: depois de cada lance aceito, nesta ordem: (1) sem lances legais e em xeque → vitória
  `reason: 'win'`, `detail.cause: 'xequeMate'`; (2) sem lances legais e sem xeque → empate
  `'afogamento'`; (3) material insuficiente (rei × rei; rei e bispo × rei; rei e cavalo × rei; rei e
  bispo × rei e bispo com os bispos em casas da mesma cor) → empate `'material'`; (4) posição atual
  pela 5ª vez em `reps` → empate `'repeticao5'`; (5) `halfmove ≥ 150` → empate `'setentaCinco'`. Assim
  o xeque-mate no mesmo lance que completa o 75º ou a 5ª repetição vale como mate (FR-013, Edge Cases).
  - **Chave de posição** (FR-015): colocação das peças + vez + direitos de roque + casa de *en
    passant* **só se existir captura *en passant* legal**; dois estados com a mesma chave são a mesma
    posição. Lance irreversível (captura, peão, perda de direito de roque) zera `reps`.
  - **Contagens visíveis** (FR-016): lances que faltam = `ceil((100 − halfmove) / 2)` para os 50 e
    `ceil((150 − halfmove) / 2)` para os 75; mostradas quando o número fica entre 1 e 10 (contando
    "lances de cada lado", como na regra).
- **Motivo**: a ordem garante a regra "mate vence o limite" sem caso especial; a chave com *en passant*
  real evita falsos "diferentes" depois de um avanço duplo sem captura possível.

## Decisão 7 — Reivindicação de empate como lance do jogador da vez

- **Decisão**: `{claim: 'repeticao'}` é aceito quando a posição atual aparece 3 ou mais vezes em
  `reps`; `{claim: 'cinquenta'}` quando `halfmove ≥ 100`. Fora disso: "Não é possível reivindicar
  empate agora." Aceito, o estado ganha `result = {winner: null, reason: 'draw', detail: {cause:
  'repeticao3' | 'cinquenta'}}`. A visão do assento da vez traz `claims: {repeticao: bool, cinquenta:
  bool}` e o cliente só mostra o botão quando o valor é `true` (FR-014). `legalMoves` **não** inclui
  reivindicações (assim o computador e o sorteio de reserva da base nunca reivindicam, FR-042); o teste
  de coerência `legalMoves × applyMove` registra essa exceção.
- **Motivo**: a reivindicação só vale na vez do jogador, que é exatamente a regra da base para `move`;
  não precisa de ação nova no protocolo. Contra o computador, o humano também reivindica (US4 cenário 7).
- **Alternativas**: ação nova `claimDraw` na base (mais código genérico para uma regra de um jogo só);
  reivindicação "anunciando o lance" do regulamento (fora do escopo, Assumptions).

## Decisão 8 — Proposta de empate e desistência

- **Decisão**: a **desistência com confirmação** já existe na base e no `match-ui.js` (ação `resign`,
  diálogo "Desistir da partida?"); nada muda. A **proposta de empate** usa, sem nenhuma mudança, a
  extensão opcional da base da 013 ([013 › contracts/draw-offer.md](../013-damas/contracts/draw-offer.md):
  `rules.drawOffer = true`, ações `offerDraw`/`answerDraw`, proposta só na vez de quem propõe, recusa
  implícita quando o adversário joga, `drawBlocked` até o próximo lance, sem pedido pendente entre
  partidas, proibida em mesas `cpu`/`demo`), que já atende à FR-017.
  - **Se a 013 já estiver na `main`**: o Xadrez só declara `drawOffer: true`.
  - **Se não**: o Xadrez traz a extensão idêntica ao contrato da 013 (mesmos nomes, mensagens e
    testes; resumo em [contracts/base-extensions.md](./contracts/base-extensions.md) › 3), e a 013 a
    reaproveita depois.
  O resultado por acordo é `reason: 'draw'`, `detail: {cause: 'acordo'}`; o Xadrez usa a mesma chave
  `detail.cause` da 013 em todos os resultados, para o texto do resultado funcionar com a extensão
  vinda de qualquer uma das duas features.
- **Motivo**: FR-017, FR-018 e FR-036 (recursos opcionais para os demais jogos); uma implementação
  única para os dois jogos de tabuleiro que pedem proposta de empate.

## Decisão 9 — Relógio na base, decidido pelo host

- **Decisão**: extensão opcional `rules.clock` na base (contrato em
  [contracts/base-extensions.md](./contracts/base-extensions.md)):
  - **Opção**: `meta.options` ganha `{key: 'relogio', type: 'select', default: 'sem', choices: sem, 5,
    10, 15}`; `rules.clock.initialMs(options)` devolve 0 (sem relógio) ou os minutos × 60 000.
  - **Onde vale**: só em mesas `pvp`; mesas `cpu` e `demo` não têm relógio (Assumptions).
  - **Estado** (`match.clock`): `initialMs`, `remaining: [ms, ms]`, `running` (assento ou `null`),
    `since` (`ctx.now()` em que o relógio que corre foi ligado), `timer`.
  - **Início** (FR-022): nenhum relógio corre antes do primeiro lance; depois do primeiro lance das
    brancas corre o relógio das pretas; a partir daí corre sempre o do jogador da vez. Só o primeiro
    lance das brancas é livre (a mesa acabou de se formar); o primeiro lance das pretas já conta tempo.
    A spec (FR-022, US3 cenário 2 e Assumptions) diz o mesmo; a escolha fica registrada no
    `PENDENCIAS.md` para o dono revisar no teste em aparelho (T072).
  - **Contagem**: o tempo restante é sempre `remaining[running] − (now − since)`, calculado com
    `ctx.now()`; nunca por "tique" de timer. Um timer do host (`ctx.setTimeout`) dispara no instante
    previsto do fim; ao disparar, recalcula e, se zerou, encerra a partida. Toda ação da mesa (lance,
    reivindicação, proposta) também confere o relógio **antes** de validar: se o tempo do autor já
    zerou, a partida termina por tempo e a ação é recusada ("Seu tempo acabou."), como pede o Edge
    Case "lance enviado com o tempo já zerado".
  - **Tempo esgotado**: `rules.clock.onTimeout(state, seat)` devolve o resultado: empate
    `{cause: 'tempoSemMate'}` quando, só pelo material, o adversário de quem zerou não consegue dar
    mate com nenhuma sequência de lances legais — (a) adversário só com o rei; ou (b) adversário só com
    rei e bispos, todos em casas de uma mesma cor, e quem zerou só com rei e, no máximo, bispos nessa
    mesma cor (posição morta conhecida: nenhum bispo ataca as casas da outra cor, e o rei sempre tem
    fuga nelas); senão, vitória do adversário `{cause: 'tempo'}`, inclusive em rei e cavalo contra rei
    e peão e em bispos de cores diferentes, em que um mate (mesmo cooperativo) ainda existe (003, US7
    cenário 4; contracts/xadrez-rules.md › Resultado). Bloqueios de peões e outras posições mortas não
    são analisados (Assumptions da spec).
  - **Desconexão** (FR-024): nada pausa; o timer continua; com o tempo zerado, o resultado sai na
    hora, mesmo antes dos 5 min (Edge Case). Reconexão recebe a visão com o tempo atual.
  - **Fim** por qualquer motivo, encerramento pelo host ou fim da sala: `running = null` e timer
    cancelado (a base já cancela tudo em `dispose`).
  - **Host em segundo plano**: o app mantém a WebView "visível" com o serviço em primeiro plano (002);
    se o sistema atrasar timers, o cálculo por `ctx.now()` não muda o resultado (só o momento em que o
    fim é anunciado) e o relógio de quem não está na vez nunca anda.
  - **Visão**: cada mesa com relógio traz `clock: {initialMs, remaining: [a, b], running, at}`, com
    `remaining` já descontado até `at` (instante em que a visão foi montada no host). O cliente guarda
    o instante local em que recebeu a visão e mostra `remaining[running] − (agoraLocal − recebidoEm)`;
    como a visão chega em < 1 s na rede local e é refeita a cada lance, a diferença para o host fica
    abaixo de 1 s (SC-007) sem sincronizar relógios.
  - **Exibição** (FR-025): `m:ss`; nos últimos 30 s, ícone de alerta + texto "Pouco tempo" (não só
    cor); nos últimos 10 s, `s,d` (décimos). Atualização a cada 1 s, e a cada 100 ms nos 10 s finais
    (troca de texto, não é animação).
- **Motivo**: FR-020 a FR-025 e 003 › FR-009; o relógio depende de `ctx.now`/`ctx.setTimeout`, que as
  regras puras não têm, e pode servir a outros jogos sem mudar o contrato de regras.
- **Alternativas**: relógio dentro das regras com o horário passado em cada lance (as regras deixariam
  de ser puras e não teriam como disparar o fim por tempo sem lance); relógio decidido nos clientes
  (viola o princípio I); transmitir o relógio a cada segundo (tráfego e bateria sem ganho de precisão).

## Decisão 10 — Notação e lista de lances

- **Decisão**: SAN com letras em português (R rei, D dama, T torre, B bispo, C cavalo; peão sem letra),
  captura `x`, promoção `e8=D`, xeque `+`, mate `#`, roques `O-O`/`O-O-O`, desambiguação padrão (coluna,
  depois fileira, depois as duas), *en passant* sem sufixo. Gerada no host (motor) e guardada em
  `log`; o cliente mostra pares numerados ("12. Cf3 Cc6") num `<details>` "Lances (N)" abaixo do
  tabuleiro (FR-030), e o último lance com destaque.
- **Motivo**: Assumptions › Notação; gerar no host evita duplicar a desambiguação no cliente.

## Decisão 11 — Computador: avaliação e busca

- **Decisão** (`xadrez-ai.js`, tudo escrito pelo projeto):
  - **Avaliação** (centipeões, do ponto de vista de quem joga): material (peão 100, cavalo 320, bispo
    330, torre 500, dama 900); tabelas de posição por peça **escritas pelo projeto** (centro para
    cavalos e peões, diagonais longas para bispos, 7ª fileira para torres, rei protegido no meio-jogo e
    centralizado no final, com interpolação por fase calculada pelo material); par de bispos +30;
    peão dobrado −15, isolado −10, passado +10 a +60 pela fileira. Material insuficiente → 0.
  - **Busca**: negamax com poda alfa-beta e aprofundamento iterativo; busca de quiescência só com
    capturas e promoções (com "stand pat"); ordenação: lance da tabela de transposição, capturas por
    MVV-LVA, promoções, dois "lances matadores" por profundidade, demais; tabela de transposição em
    `Map` por Zobrist (limite de 200 000 entradas, limpa a cada escolha); extensão de 1 quando o lado
    está em xeque; mate valendo `±(100 000 − ply)` (prefere o mate mais curto e o mais longo para
    perder). **Repetição e regra dos 50 na busca**: uma posição que já está em `reps` ou no caminho da
    busca, ou com `halfmove ≥ 100`, vale 0 (o computador não repete quando está ganhando e procura
    repetir quando está perdendo).
  - **Orçamento de nós** (determinístico): a busca conta nós (inclusive de quiescência) e, ao passar
    do orçamento, interrompe a iteração em curso e fica com o melhor lance da última iteração completa
    (ou da atual, se o primeiro lance já foi resolvido com valor melhor).
  - **Níveis** (valores de partida, calibrados na Decisão 13):
    - **Fácil**: profundidade 1 + quiescência limitada a 2 000 nós; com probabilidade 0,3 joga um lance
      legal sorteado; senão sorteia entre os lances a até 150 centipeões do melhor. Não enxerga ameaças
      de 2 lances: um iniciante vence com frequência.
    - **Médio**: profundidade máxima 3, orçamento de 25 000 nós; sorteia entre os lances a até 25
      centipeões do melhor; não deixa mate em 1 nem peça de graça na mão do adversário.
    - **Difícil**: profundidade máxima 8, orçamento de 350 000 nós; empates de valor na raiz
      desfeitos pelo `random`; nos 6 primeiros meios-lances da partida, sorteia entre os lances a até
      15 centipeões do melhor (variedade de abertura sem livro de aberturas).
  - **Promoção**: a busca considera as 4 peças e devolve `promo` no lance.
  - **Informação**: `choose` monta a posição a partir dos campos do estado `board`, `turn`,
    `castling`, `ep`, `halfmove` e `reps` (não de `viewFor`, que não leva `castling`, `ep` nem `reps`);
    sem esses campos o computador não saberia rocar nem capturar *en passant* (FR-037). Todos são
    informação que um jogador humano também tem (o histórico da partida está na lista de lances); não
    há informação oculta no xadrez.
- **Motivo**: técnicas clássicas e bem conhecidas, suficientes para separar três níveis com folga
  (o difícil enxerga 4–6 meios-lances a mais que o médio); valores e tabelas do projeto (princípio V).
- **Alternativas**: livro de aberturas e tabelas de finais (conteúdo de terceiros ou grande demais);
  Monte Carlo (fraco em xadrez com o tempo disponível); "null move" e redução de lances tardios
  (aumentam a força, mas também o risco de erro; ficam como ajuste possível se a calibração pedir).

## Decisão 12 — Não travar o host: busca em partes, prazo e cancelamento

- **Decisão**:
  - **Busca em partes**: a busca é escrita como **gerador** só nos níveis de cima da árvore (nós com
    profundidade restante ≥ 3): entre um filho e outro, ela pode ceder a vez (`yield`). Abaixo disso,
    funções comuns recursivas (rápidas). Dois condutores: `runSync(gen)` (testes e séries: roda até o
    fim, sem ceder) e `runSliced(gen, {sliceMs: 25})` (host: roda até 25 ms de parede, cede ao laço com
    `MessageChannel` — ou `setTimeout(0)` se não existir — e continua). O resultado é **o mesmo** nos
    dois condutores (a ordem dos nós não depende das fatias). Uma subárvore de profundidade 2 com
    quiescência leva poucos milissegundos no celular, então nenhuma fatia passa muito de 25 ms.
  - **Base** (`cpu.js`): limite total por nível vindo de `rules.ai.limitMs(level)` (Xadrez: 2 000 no
    fácil e no médio, 5 000 no difícil; padrão 2 000 para os outros jogos); `choose` recebe um 5º
    argumento opcional `{timeLimitMs, signal}` com o tempo que sobra depois do atraso natural menos uma
    margem de 300 ms, e um sinal de cancelamento; ao cancelar a mesa (fim, encerramento pelo host,
    revanche, saída), a base sinaliza e chama `answer.cancel?.()`.
  - **Prazo de parede (rede de segurança)**: com `timeLimitMs`, a busca confere o relógio de parede a
    cada fatia; se o prazo chegar antes do orçamento de nós, devolve o melhor lance da última iteração
    completa (sempre legal). Isso só acontece com o host sobrecarregado (várias mesas difíceis ao mesmo
    tempo, aparelho mais fraco) e faz o computador jogar um pouco pior, **nunca** um lance sorteado. Nos
    testes e nas séries não há prazo: a decisão é só do orçamento de nós e do `random`.
  - **Várias mesas contra o computador**: as buscas se intercalam por fatias; cada ação humana espera no
    máximo uma fatia (≤ ~25 ms) para ser processada, então os lances das outras mesas seguem em < 1 s
    (SC-006). O prazo de parede garante o limite de 5 s por mesa mesmo com várias buscas juntas.
- **Motivo**: FR-039, SC-006 e a 003 (research, Decisão 5: "a interface aceita retorno síncrono ou
  `Promise`, para jogos pesados (Xadrez) poderem usar busca em partes"). `MessageChannel` e `setTimeout`
  existem na WebView e no Node ≥ 20 (princípio IV, núcleo sem APIs exclusivas do Node).
- **Alternativas**: Web Worker no app e `worker_threads` no Node (o núcleo teria código exclusivo do
  Node ou um adaptador injetado em `server/`, e o estado precisaria ser copiado entre fios; fica como
  evolução se a medição mostrar necessidade); busca inteira por gerador recursivo (custo por nó
  várias vezes maior); fatias só por lance da raiz (uma subárvore da raiz pode levar centenas de ms no
  celular).

## Decisão 13 — Como os níveis e o tempo são medidos

Regra herdada (003 › FR-010c, US8 cenário 3): o nível mais forte vence **≥ 70% das partidas
decididas** contra o mais fraco; respostas em ≤ 2 s (fácil, médio) e ≤ 5 s (difícil) no aparelho host
de referência, contando o atraso natural da base.

- **Séries** (`tests/xadrez-series.mjs`, fora do `npm test`; `node --test tests/xadrez-series.mjs`):
  `seeded(semente)` de `tests/match-fixtures.js`, `runSync`, sem prazo; os níveis trocam de cor a cada
  partida (cada um joga de brancas metade das vezes); partidas terminam só pelas regras (mate, empates
  automáticos); limite de segurança de 1 200 meios-lances (só para detectar laço infinito: com a
  quinta repetição e os 75 lances, partidas entre os níveis ficam muito abaixo disso) — se atingido, o
  teste **falha** (SC-012).
  - médio × fácil: N = 60; médio ≥ 70% das decididas;
  - difícil × médio: N = 40; difícil ≥ 70% das decididas;
  - difícil × fácil: N = 20; difícil ≥ 70% das decididas;
  - fácil × fácil: N = 20; vitórias dos dois lados (o fácil é derrotável);
  - cada série precisa de ao menos 10 partidas decididas (com 0 decididas o teste falha; não vale a
    exceção "0 de 0" do Jogo da Velha);
  - mede e imprime o maior tempo de `choose` por nível no computador de desenvolvimento.
  As séries são obrigatórias antes do release e a cada mudança em `xadrez-ai.js` ou na avaliação; o
  resultado (vitórias, empates, maiores tempos) vai na linha do Histórico do `PENDENCIAS.md`.
- **No `npm test`** (`tests/xadrez-ai.test.js`, < 30 s): todo lance devolvido está em `legalMoves`
  (200 posições sorteadas a partir de partidas fácil × fácil); táticas com 100% de acerto no médio e no
  difícil em 10 sementes cada — mate em 1, mate em 2 (difícil), capturar peça de graça, não deixar a
  dama atacada sem defesa, promover; o difícil escolhe o mate mais curto; nenhum nível reivindica nem
  propõe empate; mesma semente → mesmo lance; `choose` não muda o estado (congelado); orçamento
  respeitado (contagem de nós ≤ orçamento + 1 iteração de quiescência); prazo de parede de 50 ms
  devolve lance legal; cancelamento interrompe e não chama de volta; 4 partidas fácil × médio
  terminam pelas regras.
- **Tempo no computador de desenvolvimento** (meta para sobrar margem no celular, que é ~3–4× mais
  lento): maior `choose` ≤ 50 ms (fácil), ≤ 250 ms (médio), ≤ 1 100 ms (difícil) nas séries.
- **Tempo no aparelho host de referência** (SC-004): o aparelho é o celular Android intermediário do
  dono, o mesmo das medições da 003; o modelo é anotado na linha do Histórico do `PENDENCIAS.md` junto
  com o resultado. **Método**: APK de depuração, WebView inspecionada pelo `chrome://inspect` do
  computador; no console da página do host, chamar `benchmark()` exportada por `xadrez-ai.js` (roda os
  3 níveis em 12 posições fixas do meio-jogo e do final com `runSliced`, como no jogo, e devolve o
  maior tempo por nível); exigido: fácil e médio ≤ 1 100 ms e difícil ≤ 4 100 ms (5 000 − 900 do maior
  atraso natural). Conferência complementar: demonstração difícil × difícil por 40 lances sem nenhum
  lance demorado.
- **Calibração**: profundidades e orçamentos da Decisão 11 são o ponto de partida; podem ser
  **reduzidos** até cumprir tempo no aparelho e **aumentados** só com nova medição no aparelho; o valor
  final fica registrado no código e no teste. Se a ordem dos níveis falhar, aumenta-se a distância entre
  os orçamentos (o fácil e o médio ficam mais fracos), não o tempo do difícil.
- **Motivo**: séries de xadrez são longas (o difícil leva minutos por série); separá-las mantém o
  `npm test` rápido, como o E2E de layout, sem abrir mão da medição antes da entrega.

## Decisão 14 — Validação das regras: posições preparadas e contagem de lances

- **Decisão**: `tests/xadrez-perft.test.js` conta os lances legais (perft) até profundidade 4 em 6
  posições de referência amplamente publicadas e compara com os valores públicos (fatos numéricos,
  conferidos na implementação com a tabela pública de resultados de perft):

  | Posição (FEN) | P1 | P2 | P3 | P4 |
  | --- | ---: | ---: | ---: | ---: |
  | `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1` (inicial) | 20 | 400 | 8 902 | 197 281 |
  | `r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1` | 48 | 2 039 | 97 862 | 4 085 603 |
  | `8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1` | 14 | 191 | 2 812 | 43 238 |
  | `r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1` | 6 | 264 | 9 467 | 422 333 |
  | `rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8` | 44 | 1 486 | 62 379 | 2 103 487 |
  | `r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10` | 46 | 2 079 | 89 890 | 3 894 594 |

  Juntas cobrem roques (permitidos e proibidos), *en passant* (inclusive o que expõe o rei), promoções
  com e sem captura, xeques e cravadas (SC-002). Meta: arquivo inteiro < 30 s no computador de
  desenvolvimento. Além do perft, `xadrez-engine.test.js` e `xadrez.test.js` têm uma posição
  preparada (FEN) para cada item do SC-001.
- **Motivo**: o perft é a forma padrão de provar um gerador de lances; posições preparadas dão as
  mensagens e os resultados de cada regra.

## Decisão 15 — Cliente: orientação, layout e seleção

- **Decisão**:
  - **Orientação** (FR-005): jogador de pretas vê o tabuleiro girado (h1 no canto superior esquerdo);
    jogador de brancas, espectadores e host veem as brancas embaixo. Casa clara no canto inferior
    direito (FR-004). Coordenadas (a–h, 1–8) discretas na borda, do lado de quem olha.
  - **Tamanho**: o tabuleiro é quadrado, com lado = `min(largura útil, altura útil)`; em retrato de
    telas estreitas "vaza" do cartão e do respiro de `main` (`margin-inline: calc(50% − 50vw)` menos as
    áreas seguras), como no Quatro em Linha, para chegar a ~312 px em 320 px. Em paisagem baixa (faixa
    LS da 005), a altura manda: tabuleiro à esquerda, informações e ações à direita (US5 cenário 5).
  - **Seleção** (`selection.js`, funções puras): estados `idle → selected(from) → preview(from, to,
    promo?) → sent`; `needsConfirm(cellPx) = cellPx < 44`. Tocar outra peça sua troca a seleção; tocar
    a mesma peça cancela; tocar um destino `legal` → se for promoção, abre a escolha (4 botões ≥ 44 px
    com nome escrito, abaixo do tabuleiro, sem cobrir os relógios); depois, com casa < 44 px, mostra a
    prévia (peça no destino, capturada marcada) e a barra "Confirmar / Cancelar" (≥ 44 px); com casa ≥
    44 px, envia direto. Uma visão nova do host (lance do adversário, reconexão) descarta seleção e
    prévia.
  - **Sem lance otimista**: o tabuleiro só muda quando a visão do host chega (< 1 s); enquanto isso, a
    prévia fica com "Enviando…" e os controles desabilitados; na recusa, volta ao estado anterior com a
    mensagem da base.
- **Motivo**: FR-026 a FR-028, FR-032, SC-009; a confirmação explícita elimina toques errados em casas
  de ~39 px; não ter otimismo evita desfazer animações quando o relógio ou a vez recusam.
- **Alternativas**: arrastar peças (fora do escopo); ampliar a região tocada (gesto a mais, mais difícil
  de testar); confirmação sempre (atrito desnecessário em tablet).

## Decisão 16 — Peças, tabuleiro e cores do tema

- **Decisão**: as 6 peças são desenhadas pelo projeto em SVG (`pieces.js`, caminhos simples com
  silhuetas distintas: coroa com cruz para o rei, coroa de pontas para a dama, ameias para a torre,
  mitra com corte para o bispo, cabeça de cavalo, peão redondo), sem cor no desenho: preenchimento e
  contorno vêm do CSS por classe (`.pc-w`, `.pc-b`). Peça branca = preenchimento claro com contorno
  escuro; peça preta = preenchimento escuro com contorno claro (o contorno garante 3:1 contra as duas
  cores de casa). Tokens (alinhamento entre specs, ver `specs/ROADMAP-007-019.md`): só os nomes
  do contrato da 007 — casas `--board-cell` (claras) e `--board-cell-alt` (escuras, já pensada pela
  007 para xadrez e damas, ≥ 3:1 com as duas peças), `--board`, `--board-line`, `--piece-light` /
  `--piece-light-edge`, `--piece-dark` / `--piece-dark-edge`; destaques por papéis existentes:
  seleção `--highlight-text`, destino `--accent-text`, último lance `--highlight-soft` +
  `--highlight-text`, xeque `--danger-text`. Nenhum token global novo (antes havia `--board-light`,
  `--board-dark`, `--piece-edge-*`, `--board-select/target/last/check`, que criariam uma segunda
  lista de cores). Se a 007 ainda não estiver na `main`, esses mesmos nomes entram no `:root` de
  `app.css` com os valores escuros da 007 (mesmo bloco de reserva do Reversi, 010 › T004: se ele já
  existir, só se acrescentam os nomes que faltarem). A 013 usa variáveis locais `--damas-*`
  apontando para tokens da folha comum (não cria tokens globais), então não há o que reaproveitar
  dela. Destaques não dependem só de cor: destino legal = ponto (casa
  vazia) ou anel (captura); último lance = moldura nas duas casas; xeque = anel grosso + ícone no rei;
  seleção = moldura grossa. Contraste ≥ 3:1 (peça × casa, peça × peça) e ≥ 4,5:1 (textos) medido por
  teste (SC-010): `tests/xadrez-theme.test.js` lê os valores dos tokens de tabuleiro em `app.css` (nos
  dois blocos de tema, se a 007 existir) e aplica a fórmula de luminância da WCAG; se a 007 já tiver a
  tabela de pares de contraste no teste dela, os pares do Xadrez entram lá e este arquivo só confere
  que o CSS/JS do jogo não tem cor literal.
- **Motivo**: FR-033, SC-010, princípio V (sem fontes de xadrez nem imagens de terceiros) e a regra
  "nenhuma cor fixa no CSS/JS do jogo" (007, FR-020).
- **Alternativas**: caracteres Unicode de xadrez (dependem da fonte do aparelho, desenho de terceiros e
  contraste imprevisível); imagens PNG (pesadas, sem tema).

## Decisão 17 — Movimento (feature 008)

- **Decisão**:
  - **Com a 008 na `main`**: lance = "deslocar peça" da origem ao destino (no roque, rei e torre juntos);
    captura = "capturar" na peça que sai (fantasma da 008); xeque = "destacar" no rei; computador
    pensando = "aguardar" (já da base). "Reduzir animações" da 008 vale como `prefers-reduced-motion`.
  - **Sem a 008**: transição local em CSS só dentro de `@media (prefers-reduced-motion:
    no-preference)`: `transform: translate` invertido (técnica FLIP: o DOM já mostra a posição final, a
    peça parte de onde estava) em 180 ms, capturada some com `opacity` em 120 ms, pulso curto no rei em
    xeque (2 × 300 ms).
  - Em qualquer caso: anima só lances novos com o tabuleiro já na tela (não na primeira pintura, na
    troca de mesa nem na reconexão, FR-034); uma visão nova encerra a animação no estado final; nada
    atrasa a próxima ação; com movimento reduzido, último lance e xeque continuam marcados (estáticos)
    e o relógio continua trocando de número (não é animação).
- **Motivo**: FR-034, SC-011 e 008 › FR-031.

## Decisão 18 — Texto do resultado com motivo

- **Decisão**: usar o gancho opcional `texts.outcome(table, mySeat)` do `match-ui.js` (trazido pela
  013; se ela não chegou, o Xadrez o traz com o mesmo contrato: quando devolve texto, ele substitui o
  `outcomeText` padrão; quando devolve `null`, vale o padrão). O Xadrez devolve, a partir de
  `outcome.detail.cause`: "Xeque-mate! Você venceu." / "Xeque-mate. Brancas venceram."; "Empate por
  afogamento."; "Empate por material insuficiente."; "Empate por repetição." (reivindicada); "Empate:
  a mesma posição pela quinta vez."; "Empate pela regra dos 50 lances."; "Empate: 75 lances sem captura
  nem movimento de peão."; "Empate por acordo."; "Tempo esgotado! Você venceu." / "Seu tempo acabou.";
  "Tempo esgotado, mas o adversário não tinha como dar mate: empate." Desistência, abandono e
  reivindicação por ausência continuam com os textos da base (FR-019).
- **Motivo**: FR-019; um gancho genérico serve a qualquer jogo, e os textos ficam no jogo.

## Decisão 19 — Acessibilidade

- **Decisão**: tabuleiro como `role="group"` rotulado ("Tabuleiro de xadrez, você joga de brancas");
  cada casa é um `<button>` com rótulo "e4, cavalo branco" / "e4, vazia" (+ ", destino possível",
  ", último lance", ", em xeque"); ordem de foco da fileira de cima para baixo como o jogador vê;
  região `aria-live="polite"` anuncia cada lance aceito ("Pretas: cavalo de g8 para f6.", "Brancas:
  roque pequeno.", "… Xeque!") e o resultado. Textos gerados por funções puras exportadas por
  `xadrez.js` (`squareLabel`, `moveAnnouncement`), testadas em Node. Relógio com `role="timer"` e
  rótulo "Tempo das brancas: 4 minutos e 12 segundos" atualizado sem anunciar a cada segundo (só o aviso
  de "Pouco tempo" é anunciado).
- **Motivo**: FR-035 e US5 cenário 8; mesmo padrão do Jogo da Velha e do Quatro em Linha (sem
  `role="grid"`, que exigiria navegação por setas).

## Decisão 20 — Catálogo

- **Decisão**: `meta`: `name: 'Xadrez'`, `icon: '♞'` (emoji/caractere de reserva só para a lista
  antiga; o cartão usa `icon.svg`), `description` completa ("Xadrez com regras oficiais: roque, en
  passant, promoção e todos os empates. Relógio opcional, mesas simultâneas, escolha do host ou quem
  ganha fica."), `playersLabel: 'Em duplas por mesa ou contra o computador'`, `shortDescription:
  'O clássico de estratégia, com relógio opcional e computador em três níveis.'` (75 caracteres),
  `color: 'orange'`, `minPlayers: 1`, `maxPlayers: 200`, `options: [relógio]`. Ícone do cartão: cavalo
  estilizado do próprio `pieces.js` sobre casas alternadas, arte do projeto.
- **Cor**: laranja (`orange`), pela tabela de cores do catálogo em `specs/ROADMAP-007-019.md`: os
  vizinhos na ordem final são Dominó (`cream`) e Ludo (`sun`), então creme repetiria o Dominó. O
  teste de vizinhos de `catalog-meta.test.js` confere no registro (último da grade).
- **Motivo**: FR-001 e regra de vizinhos da 006.

## Decisão 21 — Dependências das irmãs: o que muda conforme a ordem de chegada

| Irmã | Se já estiver na `main` | Se ainda não estiver |
| --- | --- | --- |
| 007 tema | tokens de papel e teste de cores fixas dela; tokens de tabuleiro com valores claro e escuro; capturas nos dois temas | tokens criados no bloco atual de `app.css` (só escuro); teste de contraste próprio; o jogo passa a seguir a 007 quando ela chegar, sem mudar regra |
| 008 animações | movimentos nomeados e "Reduzir animações" | FLIP local sob `prefers-reduced-motion: no-preference` |
| 013 damas | `drawOffer` (só declarar `true`), `texts.outcome` dentro de `outcomeText`, `drawOfferUi`, padrão `selection.js`; a 013 usa variáveis locais `--damas-*` (não cria tokens globais de tabuleiro), então os tokens do Xadrez seguem a regra da linha da 007 | o Xadrez traz `drawOffer`, `drawOfferUi` e `texts.outcome` idênticos ao contrato da 013 ([base-extensions.md](./contracts/base-extensions.md) › 3 e 4) |
| 009 quatro em linha | `texts.win` existe, não é usado (o Xadrez usa `texts.outcome`) | nada |

## Decisão 22 — Desempenho da rede e da visão

- **Decisão**: a visão de uma mesa leva `board` (64 caracteres), `log` só com SAN e casas
  (≈ 20 bytes por meio-lance), capturadas, `last`, `inCheck`, contagens e, para o assento da vez,
  `legal`/`blocked`/`claims` (em média < 1 KB); `reps` **não** vai na visão (só `repCount` da posição
  atual). Meta: < 8 KB por mesa numa partida de 150 lances. O relógio não gera tráfego entre lances
  (Decisão 9). SC-003/SC-006 verificados como nos outros jogos (8 jogadores simulados em 4 mesas, uma
  delas contra o difícil, medindo o tempo de processamento das ações humanas com a busca em curso).
- **Motivo**: a central manda a visão inteira a cada atualização; manter a visão pequena preserva o
  < 1 s em redes de celular.

## Decisão 23 — Motor de terceiros

- **Decisão**: **não usar** motor de terceiros. O motor e a busca do projeto (Decisões 3 e 11) cumprem
  a spec: o difícil não precisa ser forte em nível de torneio, só vencer o médio em ≥ 70% e responder
  em ≤ 5 s.
- **Motivo**: FR-040 e princípio IV (preferir próprio; terceiros só com licença permissiva,
  vendorizado e no `LICENSE`); motores conhecidos de alto nível têm licenças incompatíveis com a
  licença proprietária do projeto ou são grandes demais para a WebView, e trariam a manutenção de
  código externo. Se a calibração mostrar que o difícil não separa do médio dentro de 5 s, a primeira
  saída é ajustar a própria busca (Decisão 11, alternativas), não trocar de motor.

## Decisão 24 — Versão e entrega

- **Decisão**: versão MINOR **3.x.0 (definida no release)**, com `versionCode` seguinte ao último
  publicado e a chave fixa (instala por cima). Nenhum identificador de rede ou armazenamento muda.
  Trabalho direto na `main`, com `PENDENCIAS.md` atualizado em cada commit (P9: Xadrez entregue fecha a
  etapa de jogos da 003). Validação do dono em 2 aparelhos reais (SC-013) antes de marcar como
  concluído.
- **Motivo**: spec (Assumptions › Versão) e constituição (identidade só muda em MAJOR).
