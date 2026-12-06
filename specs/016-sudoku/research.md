# Research: Sudoku

As decisões do dono vêm da [spec 003](../003-jogos-classicos/spec.md) (Clarifications, US5, FR-008,
FR-009, FR-010b, FR-010c, FR-018, SC-009, SC-010) e estão citadas na [spec](./spec.md), seção
"Decisões do dono do produto". Abaixo, as decisões técnicas deste plano. Não restam itens "NEEDS
CLARIFICATION".

## Decisão 1 — Reaproveitar a base de quebra-cabeças da 015, com campos opcionais

- **Decisão**: o Sudoku é um módulo de regras de quebra-cabeça transformado em plugin por
  `createPuzzleGame(rules, meta)` (`public/core/match/puzzle-game.js`, [plano 015](../015-resta-um/plan.md),
  Decisão 1 da pesquisa dela). O Sudoku precisa de diferenças que entram como **campos opcionais**
  do módulo de regras, com padrão igual ao comportamento do Resta Um:

  | Campo opcional | Padrão (Resta Um) | Sudoku |
  | --- | --- | --- |
  | `levels` | ausente (sem níveis) | `['facil', 'medio', 'dificil']` |
  | `prepare(options, random)` + `fallback(options, random)` | ausente: `init` síncrono | iterador em fatias com prazo e banco (Decisões 5 e 6) |
  | `secret` (o desafio tem parte só do host) | ausente | solução guardada fora de qualquer visão (Decisão 8) |
  | `lateJoin` | `'spectate'` | `'join'`: entra na corrida jogando, tempo desde o início (FR-028) |
  | `pausable` | `false` | `true` só no modo livre (US4, cenário 5) |
  | `rankKey(entry, phase)` com `phase` `'live'`/`'final'` | uma chave só | ao vivo por casas preenchidas; no fim por casas certas (Decisão 12) |
  | `recordResult(row, result, place)` | ausente | colunas próprias no placar de corridas (Decisão 16) |
  | `limits` (opções de tempo-limite) | `[3, 5, 10, 0]` | `[0, 10, 15, 20, 30]` (FR-018); nas opções de início, em texto (`'0'`, `'10'`…), como na 015 (Decisão 20) |
  | `finishable` | `true` (ação `finish`) | `false`: no livre, `finish` contaria grade errada como concluída |
  | `summary`, `moveEvent`, `scoreKey`; `legalMoves` opcional | `summary(state)`, evento `jumped`, ordem do placar da 015, `legalMoves` presente | ver [contracts/sudoku-rules.md](./contracts/sudoku-rules.md) › Campos opcionais da base |

- **Motivo**: princípio III (jogo como plugin), sem duplicar corrida, livre, relógio, ranking e
  placar; a 015 já previu os campos opcionais ("diferenças do Sudoku entram como campos opcionais").
- **Ordem de entrega**: se o Sudoku for implementado antes do Resta Um, ele cria a base seguindo os
  contratos da 015 e acrescenta os campos acima; se vier depois, só os acrescenta. Em ambos os
  casos, os testes da base rodam também com um quebra-cabeça fictício sem os campos opcionais, para
  provar que o comportamento padrão não muda.
- **Alternativas**: (a) base de turnos com mesas de 1 assento — arrastaria vez, revanche e
  computador, que não existem aqui (003 › FR-010c); (b) Sudoku com corrida e livre próprios —
  duplicação com a 015.

## Decisão 2 — Representação da grade

- **Decisão**: índice de casa `i = linha × 9 + coluna` (0 a 80). Desafio e solução como texto de 81
  caracteres (`'0'` = vazia, `'1'`–`'9'`). Na grade do jogador: `values` (81 inteiros, 0 = vazia,
  só números do jogador), `notes` (81 inteiros, máscara de bits: bit `d` ligado = anotação `d`) e
  `history` (pilha de alterações para desfazer). Os números dados ficam só em `givens` e nunca
  entram em `values`.
- **Motivo**: texto de 81 caracteres é compacto na visão e fácil de testar e comparar; máscaras de
  bits deixam candidatos e anotações rápidos no resolvedor e pequenos na rede.
- **Vizinhos**: `sudoku-grid.js` pré-calcula, uma vez, as 27 unidades (9 linhas, 9 colunas, 9 blocos)
  e os 20 vizinhos de cada casa; o mesmo módulo é importado pelo cliente (`/core/games/sudoku-grid.js`)
  para conflitos e realces, sem dados secretos.
- **Alternativas**: matriz 9×9 aninhada — mais verbosa na rede e nos testes; anotações como listas —
  maiores e mais lentas.

## Decisão 3 — Resolvedor lógico e definição dos níveis (FR-003)

- **Decisão**: `sudoku-solver.js` resolve como uma pessoa: mantém candidatos por casa e, a cada passo,
  aplica **a técnica mais simples que avança**, voltando ao início da lista depois de cada avanço.
  As técnicas, todas métodos gerais de resolução implementados pelo projeto, ficam em três camadas:

  | Camada (nível) | Técnicas |
  | --- | --- |
  | 1 — fácil | **único na casa** (só um candidato possível) e **único no grupo** (o número só cabe numa casa da linha, coluna ou bloco) |
  | 2 — médio | **pares nus** e **pares ocultos**; **candidatos alinhados no bloco** (apontando para linha/coluna) e **linha ou coluna restrita a um bloco**; **trios nus** |
  | 3 — difícil | **trios ocultos**; **X-Wing**; **Swordfish**; **asa XY** (XY-Wing) |

  `grade(puzzle)` devolve `{ solved, level, steps }`: `solved` diz se as técnicas bastaram;
  `level` é a camada mais alta usada; `steps` conta o uso de cada técnica (para testes e
  calibração). **Não há tentativa e erro** em nenhuma camada: se nenhuma técnica avança, o
  resolvedor para com `solved: false`, e esse desafio não é aceito em nível nenhum.
- **Classificação**: fácil = `solved` e `level = 1`; médio = `solved` e `level = 2`; difícil =
  `solved` e `level = 3`. É exatamente o FR-003: o nível é a técnica exigida, e não a quantidade de
  números dados.
- **Por que "resolvido pela lógica" implica solução única**: cada técnica só elimina candidatos que
  são impossíveis em **qualquer** solução; se elas terminam a grade, nenhuma outra solução existe.
  Mesmo assim, a unicidade é conferida de novo por um contador independente (Decisão 7).
- **Alternativas**: (a) nível pela quantidade de números dados — não mede dificuldade real e o FR-003
  proíbe; (b) nível pelo número de retrocessos de uma busca — mede a máquina, não a pessoa, e
  admitiria desafios que pedem tentativa e erro; (c) incluir cadeias e coloração no difícil —
  dificuldade além do público de festa e resolvedor mais lento no aparelho host.

## Decisão 4 — Gerador

- **Decisão**: em três etapas, todas com o `random` injetado (determinismo nos testes):
  1. **Solução completa**: busca com retrocesso sobre a grade vazia, escolhendo a casa com menos
     candidatos e testando os números em ordem sorteada (milissegundos).
  2. **Remoção guiada**: percorre as casas em ordem sorteada, aos pares simétricos pelo centro
     (rotação de 180°); retira o par se o resolvedor, **limitado às camadas do nível pedido**, ainda
     termina a grade; senão devolve o par. Para quando chega à meta de números dados do nível ou
     quando nenhuma retirada é possível. **Só no difícil**, e só se a meta ainda não foi atingida,
     uma passada final com casas isoladas (sem par) aproxima o desafio do mínimo; no fácil e no
     médio a grade fica sempre simétrica pela rotação de 180° (o teste confere a simetria nesses
     dois níveis).
  3. **Aceite**: o desafio é aceito só se `grade()` devolver exatamente o nível pedido (o médio
     precisa de pelo menos uma técnica da camada 2; o difícil, de pelo menos uma da camada 3) e se o
     contador independente confirmar solução única. Senão, nova tentativa a partir da etapa 1.
- **Metas de números dados** (valores iniciais, calibrados na fase 1 de implementação com o próprio
  gerador e registrados no `PENDENCIAS.md` se mudarem): fácil para entre 36 e 40 (meta sorteada
  nessa faixa); médio entre 28 e 33; difícil até o mínimo que o resolvedor aceitar (em geral, 22 a
  30). A spec deixou a contagem ao plano e só como exemplo (Assumptions); o que vale é a técnica.
- **Testes de faixa**: fácil sempre com pelo menos 36 números dados; médias por nível estritamente
  decrescentes (fácil > médio > difícil) nas séries do SC-001.
- **Alternativas**: remover casas soltas sem simetria — desafios com aparência desequilibrada;
  remover até o mínimo em todos os níveis — o fácil ficaria com poucos números e seria cansativo.

## Decisão 5 — Geração em fatias, prazo e desafios prontos de reserva

- **Decisão**: a geração é um **iterador** (`prepareSteps(level, random)`), que devolve o controle a
  cada pequena unidade de trabalho (uma tentativa de retirada, um passo da busca). `sliced.js`
  executa o iterador em **fatias de até 25 ms** com `ctx.setTimeout(…, 0)` entre elas e
  `ctx.now()` para medir, de modo que o host continua atendendo jogadas e montando visões dos outros
  jogadores enquanto gera. Cada pedido tem **prazo de 2,5 s contado a partir do pedido** (inclusive o
  tempo esperando na fila); vencido o prazo, a base chama `rules.fallback` (banco, Decisão 6), que
  responde em milissegundos.
- **Fila única**: um pedido de cada vez (FIFO), para não dividir a CPU do host entre várias gerações.
  No modo livre, com 8 jogadores pedindo ao mesmo tempo, quem esperaria além do prazo recebe o
  desafio do banco — todos recebem em < 3 s (SC-002).
- **Reserva pronta**: com a fila vazia, a base gera em segundo plano **um desafio de reserva por
  nível** (fatias com a mesma regra) e repõe a reserva quando ela é usada. Na prática, "Nova
  corrida" e "Novo desafio" saem na hora. A reserva vive na instância do jogo, só no host, e some no
  `endGame`.
- **"Tentar de novo"** (Edge Cases da spec): se o preparo lançar erro inesperado ou não terminar em
  10 s (ex.: o host ficou em segundo plano e o sistema adiou os temporizadores), a fase de preparo
  passa a `failed` e o host vê "Tentar de novo"; nenhum jogador recebe grade incompleta.
- **Segundo plano no Android**: a WebView pode adiar temporizadores com o app do host em segundo
  plano; o prazo é conferido a cada fatia, então o banco entra na primeira fatia depois do prazo. O
  serviço de primeiro plano do host (já existente) reduz esse risco.
- **Alternativas**: (a) gerar de uma vez, sem fatias — trava o host por até segundos e atrasa o
  ranking dos outros (SC-003); (b) Web Worker — o núcleo roda também no Node (constituição: sem APIs
  exclusivas), e worker no Node e na WebView têm interfaces diferentes; (c) sem prazo — o difícil
  pode passar de 3 s num aparelho de entrada.

## Decisão 6 — Banco de base e transformações

- **Decisão**: `public/core/games/sudoku-banco.js` guarda **24 desafios por nível** (dados + solução,
  texto de 81 caracteres cada, ~12 KB), gerados pelo próprio projeto com o mesmo gerador por um
  script de desenvolvimento (`scripts/sudoku-banco.mjs`, Node puro, semente fixa e registrada no
  cabeçalho do arquivo gerado). `fromBank(level, random)` sorteia um desafio do nível e aplica
  transformações aleatórias que **preservam a solução única e a técnica exigida**: troca dos números
  (permutação de 1–9), troca de linhas dentro de cada faixa, de colunas dentro de cada pilha, de
  faixas, de pilhas e transposição — mais de 10¹² variações por desafio de base.
- **Motivo**: garante SC-001 e SC-002 por construção, mesmo no pior caso. As técnicas da Decisão 3
  são invariantes a essas transformações (o teste confere: o nível de 50 transformações sorteadas é
  sempre o do desafio de base). FR-002 proíbe lista **copiada de terceiros**; o banco é criado pela
  central do projeto e cada uso é um desafio novo.
- **Sem repetição na sessão**: a base evita repetir o mesmo desafio de base para o mesmo jogador
  enquanto houver outros no nível (registro só em memória).
- **Visível só em diagnóstico**: a visão do host leva `prep: { ms, source: 'gerado' | 'banco' }`
  do último preparo, sem exibição na tela, para a medição manual do SC-002 (quickstart).
- **Alternativas**: banco sem transformação — repetiria desafios; banco maior — mais bytes no APK sem
  ganho perceptível.

## Decisão 7 — Unicidade conferida de forma independente

- **Decisão**: `countSolutions(puzzle, limit = 2)` em `sudoku-solver.js`, busca com retrocesso sobre
  máscaras de bits (casa com menos candidatos primeiro), para ao achar a segunda solução. O gerador
  chama uma vez no aceite (custa milissegundos); os testes do SC-001 chamam para todos os 300
  desafios das séries e para os 72 do banco, e conferem que a única solução é igual à guardada.
- **Motivo**: o SC-001 pede 100% com solução única; uma conferência por outro caminho pega erros do
  resolvedor lógico (uma técnica com defeito poderia "resolver" uma grade ambígua).

## Decisão 8 — A solução nunca sai do host antes do fim (FR-005, SC-004)

- **Decisão**: o desafio tem duas partes: pública (`id`, `level`, `givens`) e secreta (`solution`).
  A base guarda o desafio inteiro num mapa interno e entrega às regras e às visões só a parte
  pública. Só três funções recebem a solução: `rules.verify(board, challenge)` (conferir a
  conclusão), `rules.result(board, challenge)` (casas certas e erradas no fim) e
  `rules.viewFor(board, publicChallenge, { reveal: challenge })`, chamada com `reveal` apenas depois do fim do
  desafio daquele jogador (no livre: ao concluir ou abandonar; na corrida: no fim da corrida).
- **Progresso público**: o ranking ao vivo usa casas **preenchidas**, nunca casas certas (spec ›
  Assumptions), então nem a tela do host revela acertos.
- **Conflitos sem a solução**: o destaque de conflitos é calculado no aparelho do jogador por
  `sudoku-grid.js`, só com a grade dele (003 › FR-018).
- **Arquivos estáticos**: `public/core/` é servido aos navegadores, então `sudoku-solver.js` e
  `sudoku-banco.js` podem ser baixados por quem quiser. Isso não entrega a solução de nenhum
  desafio: o banco só guarda desafios de base, e cada uso é transformado com o `random` do host
  (mais de 10¹² variações); usar o resolvedor equivale a usar qualquer resolvedor externo, o que
  nenhum jogo de Sudoku consegue impedir. O FR-005 trata do que o host **envia**; o cliente do jogo
  importa só `sudoku-grid.js` (T071 confere).
- **Teste (SC-004)**: em corridas e no livre simulados, a cada mudança, a visão de cada destinatário
  (jogador, host, host com "Jogar também", jogador que entrou no meio) e cada evento emitido são
  serializados; o teste confere que não aparece o campo `solution` nem a solução como texto ou lista
  antes do fim, e que, depois do fim, ela aparece só na visão do próprio jogador.

## Decisão 9 — Jogadas, anotações, limpeza automática e desfazer

- **Decisão**: jogadas pela ação `move` com `op`:
  - `place {cell, digit, autoClear}` — coloca; o mesmo número de novo apaga (US1, cenário 5); com
    `autoClear` (vem da opção local do jogador, Decisão 19) retira `digit` das anotações dos 20
    vizinhos;
  - `note {cell, digit}` — liga ou desliga a anotação; só em casa sem número ("Apague o número da casa
    para anotar.");
  - `erase {cell}` — apaga o número; se não há número, apaga as anotações da casa.
  - `undo` (ação separada) — desfaz a última alteração.
  Casa com número dado recusa `place`, `note` e `erase` com "Este número faz parte do desafio."
- **Anotações escondidas**: colocar um número não apaga as anotações da própria casa; elas ficam
  guardadas e só não aparecem enquanto houver número (US3, cenário 4).
- **Histórico**: cada jogada aceita empilha uma alteração com o valor anterior da casa e as máscaras
  anteriores de todas as casas que mudaram (inclusive as limpas automaticamente); `undo` restaura
  tudo de uma vez. Sem limite dentro do desafio (FR-008); o histórico fica no host e sobrevive à
  reconexão; a visão leva só `canUndo`.
- **Imutabilidade**: `applyMove` e `undo` devolvem estado novo e nunca mudam o recebido (como na
  003).
- **Alternativas**: limpeza automática decidida no host por preferência guardada no host — a spec
  quer a opção só no aparelho (FR-016); enviá-la em cada jogada mantém o host sem estado de
  preferência.

## Decisão 10 — Conflitos, grade completa e conclusão

- **Decisão**: `status(board, givens)` devolve `'playing'` (há casa vazia), `'conflicts'` (grade
  completa com algum número repetido numa unidade) ou `'full'` (completa sem repetições). Em
  `'full'`, a base chama `rules.verify` (igual à solução); com solução única é sempre verdade, mas a
  conclusão só vale com a conferência do host (spec › Edge Cases). Em `'conflicts'`, o jogador
  recebe o aviso "A grade está completa, mas há números repetidos" (evento `fullConflicts`, só para
  ele), sem indicar quais quando o destaque estiver desligado, e o tempo continua (FR-013).
- **Teclado**: o cliente marca como completo o número que aparece 9 vezes ou mais em dados + jogador,
  sem desativá-lo (FR-012).

## Decisão 11 — Relógio, contagem, tempo-limite e pausa

- **Decisão**: igual à 015 (Decisão 5 da pesquisa dela): o host mede tudo com `ctx.now()`; a visão
  leva `serverNow`, `startedAt`, `endsAt`, `countdownEndsAt` e, no livre, `pausedMs`/`pausedAt`; o
  cliente conta localmente a partir do deslocamento `serverNow − Date.now()`, sem mensagens por
  segundo.
- **Contagem de 3 s (FR-019)**: o desafio é preparado antes; a contagem só começa com ele pronto; a
  visão dos jogadores **não leva os números dados durante a contagem** (todos veem a grade no mesmo
  instante, em `startedAt`); jogadas na contagem são recusadas ("Espere a contagem terminar.").
- **Tempo-limite**: 0 (sem limite, padrão), 10, 15, 20 ou 30 min (FR-018); `endsAt = startedAt +
  limite`, agendado com `ctx.setTimeout`.
- **Pausa (só livre)**: `pause` guarda `pausedAt`; `resume` soma ao `pausedMs`; enquanto pausado, a
  visão do jogador leva a grade com `status: 'paused'` e **sem** `givens`, `values` e `notes`
  (grade oculta; contracts/sudoku-protocol.md › Visão) e jogadas são recusadas
  ("Continue o desafio para jogar."). Tempo = `agora − startedAt − pausedMs` (menos a pausa em
  curso). Na corrida, `pause` é recusado ("Na corrida não há pausa.").
- **Livre e conexão**: no livre o tempo é só informativo e não pausa sozinho ao cair; ao voltar, o
  jogador pode pausar. Registrado assim por simplicidade (não há competição no livre).

## Decisão 12 — Classificação, empates e progresso ao vivo (FR-020, FR-021)

- **Decisão**: `rankRace` da 015 (função pura em `race.js`) com a chave fornecida por
  `rules.rankKey(entry, phase)`; chaves comparadas em ordem lexicográfica; chave igual divide a
  posição (1, 1, 3). Chaves do Sudoku:

  | Situação | Chave |
  | --- | --- |
  | Concluiu (ao vivo e no fim) | `[0, floor(tempo_ms / 100)]` — tempos iguais ao décimo de segundo dividem a colocação (spec › Edge Cases) |
  | Não concluiu, ao vivo | `[1, −preenchidas]` — posição provisória; nunca usa casas certas |
  | Não concluiu, no fim | `[1, −certas, erradas, nome normalizado]` — desempate: menos erradas, depois ordem alfabética (comparação em pt-BR, sem diferenciar maiúsculas e acentos) |

- **Progresso**: `preenchidas / a preencher`, onde "a preencher" = 81 − números dados; `certas` e
  `erradas` só são calculadas no fim (Decisão 8).
- **Nomes iguais**: dois jogadores com o mesmo nome, mesmas certas e mesmas erradas dividem a posição
  (raro e justo).

## Decisão 13 — Cores e tema (spec 007)

- **Decisão**: `style.css` do Sudoku usa só variáveis CSS, por papel
  ([contracts/sudoku-ui.md](./contracts/sudoku-ui.md) › Papéis de cor). Hoje: `--card` (fundo das
  casas), `--card-2` (fundo dos números dados), `--line` (linhas finas), `--text` (linhas grossas
  dos blocos e números), `--muted` (anotações), `--highlight` e `--tint-sun-soft` (seleção e sua
  linha/coluna/bloco), `--tint-orange-soft` (mesmo número), `--danger` (conflito), `--ok`
  (conclusão). Se a 007 já existir, os mesmos papéis passam aos tokens dela, sem cor fixa no jogo.
- **Distinção sem cor (FR-031, US1 cenário 1)**: dado = peso 800 + fundo próprio; do jogador = peso
  500; anotação = tamanho pequeno em posição fixa; seleção = borda grossa; linha/coluna/bloco = fundo
  suave; mesmo número = sublinhado; conflito = sublinhado ondulado + marca "!" no canto. O E2E tira
  captura em escala de cinza para a revisão.
- **Contraste (SC-010)**: números dados e do jogador ≥ 4,5:1 contra o fundo da casa em todos os
  estados (normal, linha/coluna/bloco, mesmo número, selecionada, conflito), em cada tema
  disponível; conferido pelo E2E. Laranja e amarelo nunca são cor de texto sobre creme (regra da
  007): no tema claro eles só pintam fundos e bordas.

## Decisão 14 — Animações (spec 008)

- **Decisão**: se a 008 já existir, o cliente usa os movimentos nomeados dela, dentro dos limites
  dela (jogo ≤ 600 ms, celebração ≤ 3 s encerrável, sem fila, sem animar o passado ao reconectar):

  | Momento | Movimento da 008 |
  | --- | --- |
  | Selecionar casa | "selecionar" (sem mudar o tamanho da casa nem a área de toque) |
  | Número colocado | "entrar" (escala e opacidade, ≈ 200 ms) |
  | Toque num número dado ou jogada recusada | "recusar" |
  | Linha, coluna ou bloco completos sem repetição | "destacar" em sequência, ≤ 600 ms — só com o destaque de conflitos ligado, para não revelar repetições a quem o desligou |
  | Contagem 3-2-1 | "contar tempo" |
  | Conclusão (e 1º lugar) | "comemorar" com o mascote "comemorando" |
  | Solução revelada no fim | "revelar" |

  Se não existir, `@keyframes` próprios só em `transform`/`opacity`, dentro de
  `@media (prefers-reduced-motion: no-preference)` (regra da 006), com as mesmas durações. Com
  reduzir movimento (do aparelho ou "Reduzir animações" da 008): contagem só troca os números,
  comemoração com o mascote parado, tudo aparece direto.
- **Gatilho**: evento `moved` só para o dono da grade (`{op, cell}`); o desenho final é sempre o da
  visão (o evento só decora); ao reconectar, nada anima.

## Decisão 15 — Participantes, entrada no meio, saída e reconexão

- **Decisão**:
  - **Participantes da corrida**: jogadores conectados ao iniciar a corrida (preparo ou contagem),
    inclusive o host com "Jogar também".
  - **Entrada no meio** (`lateJoin: 'join'`, FR-028): quem entra na sala ou se conecta pela primeira
    vez durante a contagem ou a corrida vira participante com o mesmo desafio e o tempo contado
    desde `startedAt` (aparece no ranking). Depois do fim, espera a próxima corrida vendo a
    classificação.
  - **Saída ou remoção** (`onPlayerLeave`): sai do ranking, não entra na classificação nem no placar
    (spec › Edge Cases); se era o último sem concluir, a corrida termina.
  - **Reconexão (FR-026, FR-027)**: a grade, as anotações, o histórico e o tempo ficam no host,
    ligados ao id público. Na corrida, `holdsPlayer(id)` devolve `true` para participantes enquanto
    a corrida estiver em preparo, contagem ou andamento; o tempo continua; `onPlayerStatus` marca
    "sem conexão" no ranking; se ele não voltar até o fim, entra como "não concluiu" pelo progresso
    que tinha. No livre, `holdsPlayer` devolve `false`: vale a remoção normal de 5 min da central
    (`REMOVE_AFTER.game`), coerente com o SC-009 (volta em até 5 min com 100% da grade); se for
    removido, a grade é descartada.
  - **Sem conexão no cliente**: o `puzzle-ui` mostra "Reconectando…" e bloqueia a grade e o teclado
    até o próximo estado (FR-026).
- **"Todos concluíram"**: todos os participantes ainda na sala concluíram; um participante
  desconectado sem concluir segura a corrida até voltar, até o tempo-limite ou até o host encerrar
  (como na 015, Decisão 8).

## Decisão 16 — Placar de corridas (FR-023)

- **Decisão**: placar em `ctx.session.races` (preservado entre `endGame` e `startGame`), gravado
  por `race.js` só quando uma corrida termina com classificação (todos concluíram, tempo acabou ou o
  host tocou "Encerrar corrida"). Colunas comuns da 015: `played` (+1 para cada participante na
  classificação) e `wins` (+1 para quem divide o 1º lugar). Colunas do Sudoku por
  `rules.recordResult`: `podiums` (+1 para 1º a 3º lugar) e `solved` (+1 para quem concluiu). O modo
  livre e o `endGame` no meio da corrida não gravam nada (FR-029). A contagem de resolvidos do livre
  vive só na instância do jogo, para o painel do host (FR-024).
- **Alternativa**: placar V/D/E da base de turnos — não representa colocações.

## Decisão 17 — Layout, toque e teclado numérico (FR-030)

- **Decisão**:
  - **Retrato**: grade com `width: min(100%, altura disponível)` e `aspect-ratio: 1`; cada casa é um
    botão que ocupa a célula inteira (linhas desenhadas por borda interna, sem `gap` morto). Abaixo,
    teclado de **2 linhas × 6 colunas**: `1 2 3 4 5 Lápis` / `6 7 8 9 Apagar Desfazer`. A 320 px
    (área útil ~296 px) cada tecla tem ~49 × 48 px (≥ 44 px). Lápis, Apagar e Desfazer mostram
    ícone + nome acessível; a partir de 360 px também o texto curto.
  - **Orçamento de altura a 320×568**: barra do jogador (`--topbar-h`) + linha de status (cronômetro,
    nível, 44 px) + grade (~296 px) + teclado (2 × 48 px + espaços) cabe sem rolar; o E2E confere.
  - **Paisagem baixa** (`@media (orientation: landscape) and (max-height: 500px)`): grade à esquerda
    do tamanho da altura disponível; à direita, cronômetro e teclado em **3 × 3** (1–9) mais uma
    linha com Lápis, Apagar e Desfazer, todos ≥ 44 px.
  - Alturas com `--topbar-h`, `--bottombar-h` e `--ingame-chrome-h` (contrato da 005); classe
    própria no contêiner, sem `:has()`.
  - **Sem teclado do sistema**: nenhum `input` na tela do jogo (spec › Edge Cases).
- **Motivo**: FR-006, FR-030, SC-006, SC-007; exceção de 44 px justificada no plano.
- **Alternativa**: teclado de 1 linha com 9 teclas — 33 px por tecla a 320 px, abaixo de 44 px.

## Decisão 18 — Leitor de tela e foco (FR-033)

- **Decisão**: a grade é `role="grid"` com 9 `role="row"`; cada casa é um botão com `aria-label`
  "Linha 3, coluna 5, 7, dado", "Linha 3, coluna 5, 7" ou "Linha 3, coluna 5, vazia, anotações 2 e
  6", e `aria-selected` na casa selecionada; conflitos acrescentam ", repetido" quando o destaque
  está ligado. Foco itinerante (uma casa com `tabindex=0`) e setas movem a seleção. Lápis com
  `aria-pressed` e nome "Lápis ligado"/"Lápis desligado". Avisos (conclusão, grade completa com
  repetições, "Reconectando…") numa região `aria-live="polite"`.
- **Fora de escopo**: digitar números pelo teclado físico ou do sistema (spec › Fora de escopo).

## Decisão 19 — Opções locais do jogador (FR-016)

- **Decisão**: chave `juntaai.sudoku` no `localStorage` com `{ conflicts: bool, autoClear: bool }`,
  ambas `true` por padrão. `prefs.js` lê com valores padrão quando a chave falta, é inválida ou o
  armazenamento não existe (spec › Edge Cases), e grava ao mudar. As opções ficam num painel
  "Opções" na tela do jogo; valem para o desafio atual e os próximos neste aparelho. Nunca vão para a
  rede, exceto `autoClear` como parâmetro de cada `place`.
- **Identidade**: chave nova com o prefixo `juntaai.`, como manda a constituição.

## Decisão 20 — Opções de início e catálogo

- **Decisão**: `meta.options` (formulário de opções já existente em `host.js`, com `pickerField`):
  `mode` (`race` padrão | `free`), `level` (`facil` padrão | `medio` | `dificil`) e `limit` (`'0'`
  padrão = sem limite | `'10'` | `'15'` | `'20'` | `'30'`, em minutos; ignorado no livre). Os
  valores de `limit` são **texto**, como na 015 (Decisão 13 dela): `host.js` envia o valor do
  `<select>` como texto e `normalizeOptions` (`public/core/hub.js`) compara com `===`; com números,
  a escolha do host seria trocada em silêncio pelo padrão. A base converte com `Number`. Depois,
  ações de host `setMode`, `startRace {level?, limit?}`, `endRace` e `retryPrepare`
  ([contracts/sudoku-protocol.md](./contracts/sudoku-protocol.md)).
- **Catálogo**: `meta = { id: 'sudoku', name: 'Sudoku', icon: '🔢' (reserva sem arte), minPlayers: 1,
  maxPlayers: 200, playersLabel: 'Cada um na sua grade, em corrida ou no seu ritmo',
  shortDescription: 'Complete a grade 9×9 sem repetir números, em corrida com a turma.', color:
  'mint' }` (tabela de cores do catálogo em `specs/ROADMAP-007-019.md`: vizinhos Batalha Naval
  `sun`, Resta Um `orange` e Dominó `cream`). A frase
  curta tem 65 caracteres e termina em ponto; o `playersLabel` é diferente do texto do Resta Um para
  os dois cartões não parecerem iguais. O teste `catalog-meta.test.js` existente confere tamanho,
  ponto final e vizinhos.

## Decisão 21 — Desempenho e carga

- **Decisão**: cada jogada chama `ctx.update()` (a central já agrupa envios); a visão de um jogador
  tem a própria grade (texto de 81 caracteres + 2 listas de 81 números) e, no fim, a classificação;
  a do host tem só o ranking (sem grades). Meta SC-003 conferida com 8 jogadores simulados
  (`sudoku-load.test.js`: uma jogada de cada, todas as visões montadas em < 1 s) e no emulador. A
  geração em fatias (Decisão 5) não pode deixar nenhuma fatia acima de 25 ms (teste com relógio
  real e margem).

## Decisão 22 — Aparelho host de referência e medição do SC-002

- **Decisão**: "aparelho host de referência" = o mais modesto dos 2 aparelhos reais da validação
  (SC-011), com Android 8+. Medição em três níveis:
  1. **Por construção**: prazo de 2,5 s + banco (Decisões 5 e 6); teste com relógio simulado prova
     que, passado o prazo, o desafio vem do banco e que o total fica < 3 s.
  2. **Em Node** (`sudoku-prazo.test.js`): 30 desafios por nível gerados sem prazo, com tempo real;
     o teste falha se algum passar de 750 ms (aparelho de entrada estimado como até 4× mais lento
     que o Node de desenvolvimento) e registra a taxa de uso do banco esperada; serve de alarme de
     regressão do gerador.
  3. **No aparelho** (quickstart): 10 corridas por nível no aparelho de referência, lendo
     `prep.ms` e `prep.source` na visão do host (WebView depurável do APK de depuração); todas < 3 s.

## Decisão 23 — Sem adversário computador; como os níveis são medidos

- **Decisão**: não há IA nem `ai.choose` (003 › Clarifications, 3ª pergunta; 003 › FR-010c vale só
  para jogos de duas pessoas). O que precisa ser medido são os **níveis dos desafios**, e a regra é
  a do FR-003: nos testes, cada desafio é classificado pelo resolvedor lógico (Decisão 3) e conferido
  pelo contador independente (Decisão 7):
  - séries de 100 desafios por nível com sementes fixas: 100% com solução única, 100% com
    `grade().level` igual ao nível pedido e `solved: true` (sem tentativa e erro) — SC-001;
  - cada técnica testada isoladamente em grades de candidatos montadas pelo projeto (um caso em que
    ela elimina o que deve e um em que não se aplica), para o classificador ser confiável;
  - ordem dos níveis: em cada série, o fácil nunca usa técnica das camadas 2 e 3; o médio usa pelo
    menos uma da camada 2 e nenhuma da 3; o difícil usa pelo menos uma da camada 3.
- **Sem solucionador para o jogador**: o resolvedor nunca é exposto ao cliente nem vira dica
  (spec › Fora de escopo).
