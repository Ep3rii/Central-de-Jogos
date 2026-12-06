# Research: Quiz

Decisões técnicas do plano da [spec 012](./spec.md). As decisões de produto (onde se responde,
pontuação, origem das perguntas, jogo da sala toda) já foram tomadas pelo dono e estão na spec; aqui
ficam só o "como". Não há itens pendentes de esclarecimento.

## Decisão 1 — Plugin próprio da sala toda, fora da base de partidas por turnos

- **Decisão**: o Quiz é um plugin comum da central (`public/core/games/quiz.js`, contrato
  `specs/001-central-jogos-bingo/contracts/game-plugin.md`), escrito diretamente como o Bingo, **sem**
  usar `public/core/match/` (mesas, assentos, modos, computador).
- **Motivo**: a spec herda da 003 que jogos da sala toda não têm modos de formar partidas nem
  adversário computador (FR-003; Q1/Q3 da 003, como a Forca). A base de turnos supõe assentos e vez;
  o Quiz tem todos respondendo ao mesmo tempo, com tempo corrido. Princípio III: nada muda no Bingo,
  na base de partidas nem no hub.
- **Alternativas**: (a) adaptar `turn-game.js` para "um assento por jogador" — distorce o contrato
  `turn-rules.md` e arrisca o Jogo da Velha; (b) uma base genérica "jogos da sala toda" compartilhada
  com a Forca — prematura enquanto só existe um jogo assim implementado; pode ser extraída quando a
  011 for planejada, se houver código repetido de fato.

## Decisão 2 — Opções escolhidas dentro do jogo (fase `setup`), não no modal da central

- **Decisão**: `meta.options = []`. Ao iniciar o Quiz pela central, o jogo abre na fase `setup`: o
  painel do host mostra as opções do Quiz (categorias, quantidade, tempo, origem, avanço automático)
  e o botão "Começar rodada"; os jogadores veem "O host está preparando o Quiz" com o mascote
  "esperando". O mesmo painel volta depois do pódio ("Nova rodada").
- **Motivo**: o `OptionSpec` da central só tem `select`, `number` e `boolean`; categorias são
  **múltipla escolha** e a origem depende das perguntas da festa guardadas no aparelho do host, que a
  central não conhece. O Jogo da Velha já escolhe o modo dentro do jogo (fase `lobby` da base). Assim
  `hub.js`, `normalizeOptions` e o modal da central não mudam.
- **Alternativas**: novo tipo `multi` no `OptionSpec` — mexe no hub, no `host.js` e no contrato de
  plugin por um único jogo, e ainda não resolve as perguntas da festa.

## Decisão 3 — Relógio, fases e temporizadores no host

- **Decisão**: toda contagem usa `ctx.now()` e `ctx.setTimeout` (cancelados pela central ao encerrar
  o jogo). Fases: `setup → intro (3 s) → open (tempo escolhido) ⇄ paused → reveal (4 s) → scores →
  intro …`; depois da revelação da última pergunta, `reveal (4 s) → podium`. Com avanço automático, a
  fase `scores` dura 4 s (revelação + placar ≈ 8 s, FR-028); sem ele, `scores` espera "Próxima
  pergunta". O host pode tocar "Próxima pergunta" em `reveal` ou `scores` para adiantar.
- **Tempo restante na visão**: a visão leva `remainingMs` e `durationMs` calculados no instante em que
  é gerada; o cliente conta para baixo a partir do recebimento (sem comparar relógios de aparelhos
  diferentes). Cada nova visão (alguém respondeu, por exemplo) ressincroniza o cliente.
- **Pausa**: só na fase `open`. Guarda o tempo já corrido (`elapsedMs`), cancela o temporizador e,
  ao retomar, agenda o fechamento para `durationMs − elapsedMs`. O bônus de rapidez usa só o tempo
  corrido fora da pausa (FR-013).
- **Motivo**: princípio I (host é a única fonte do tempo, FR-007); testes determinísticos com relógio
  e temporizadores simulados, como os da base de partidas (`tests/match-reconnect.test.js`).
- **Tolerância de rede** (`GRACE_MS = 500`): o temporizador de fechamento da fase `open` é agendado
  para `durationMs + GRACE_MS` (descontada a pausa). Respostas com `atElapsedMs < durationMs +
  GRACE_MS` são aceitas; as que chegam em `[durationMs, durationMs + GRACE_MS)` valem 500 (restante
  limitado a 0). O cliente mostra o tempo chegando a 0 em `durationMs` (a partir de `remainingMs`),
  então um toque feito com o tempo ainda correndo na tela chega dentro da tolerância mesmo com
  algumas centenas de milissegundos de atraso.
- **Duração de uma rodada padrão** (SC-005): 10 × (3 s de aviso + 20 s + 0,5 s de tolerância no pior
  caso + 8 s de revelação e placar) = 315 s ≈ 5,3 min, abaixo dos 6 min; conferido com relógio
  simulado em `tests/quiz.test.js`.

## Decisão 4 — Pontuação e classificação

- **Decisão**: acerto vale `Math.round(500 + 500 × restante ÷ duração)`, com
  `restante = max(0, duração − tempoCorrido)` no instante em que a resposta **chega ao host**, sempre
  entre 500 e 1000; erro, sem resposta, pergunta anulada ou autor da pergunta = 0. Os pontos de cada
  pergunta ficam guardados por jogador, e o total é a soma das perguntas não anuladas, o que torna
  "Pular pergunta" depois da revelação trivial (FR-027).
- **Classificação**: ordem por total decrescente; posição = 1 + número de jogadores com total
  **estritamente maior** (classificação com empates: 1º, 1º, 3º, FR-015); desempate só de exibição
  pelo nome (`localeCompare` em pt-BR). Pódio = todos com posição ≤ 3.
- **Placar da sessão** (FR-017): ao chegar ao pódio, quem tem posição 1 ganha uma rodada vencida e
  quem tem posição ≤ 3 ganha um pódio, **desde que tenha total maior que 0**. Rodada em que ninguém
  pontuou não dá vitória a ninguém (o pódio mostra "Ninguém pontuou nesta rodada"), evitando "todos
  em 1º" por empate em zero. Rodada encerrada pelo host antes do pódio não conta.
- **Justiça com atraso de rede**: o tempo é medido na chegada ao host, nunca informado pelo celular
  (princípio I: o cliente não decide; um tempo informado pelo cliente poderia ser forjado). O atraso
  típico numa rede local é de dezenas a poucas centenas de milissegundos; cada 0,1 s vale 2,5 pontos
  com 20 s (5 pontos com 10 s), muito abaixo da diferença entre acertar e errar (≥ 500). O host que
  joga pelo "Jogar também" no app usa o transporte em processo (atraso quase nulo); a vantagem é da
  mesma ordem e fica registrada como aceita. A abertura é enviada a todos no mesmo ciclo de difusão
  (`hub.update()` agrupa o envio), e a tolerância de 0,5 s (Decisão 3) evita recusar quem tocou a
  tempo na própria tela.
- **Alternativas**: (a) pontuação por posição de chegada (1º a responder ganha mais) — injusta com
  atrasos de rede e não é o que a spec define; (b) tempo de reação medido no celular — mais justo
  contra atraso, mas o cliente decidiria parte do resultado (princípio I) e poderia trapacear;
  (c) compensar o atraso medido de cada aparelho — complexidade alta para ganho de poucos pontos.

## Decisão 5 — Quem pode responder e quando a pergunta fecha

- **Decisão**: ao abrir cada pergunta, o host congela a lista de **aptos**: jogadores que já estavam
  na sala antes da abertura e que não são o autor dela (o host com "Jogar também" numa pergunta da
  festa). Quem entra depois só responde a partir da próxima abertura (FR-029). A pergunta fecha no
  fim do tempo ou quando todos os aptos **conectados** já responderam (FR-008); a checagem roda a
  cada resposta, a cada `onPlayerStatus` (queda) e a cada `onPlayerLeave`, e exige **pelo menos um
  apto conectado**: se todos os aptos estão desconectados (queda geral do Wi‑Fi), o tempo corre até o
  fim, para não queimar perguntas enquanto todos reconectam. Se o conjunto de aptos está **vazio**
  (ex.: só o host jogando numa pergunta da festa), a pergunta fecha logo após abrir.
- **Todos saíram**: se o `roster` fica vazio durante a rodada (`onPlayerLeave` do último), a rodada é
  encerrada sem pódio nem registro na sessão, a fase volta a `setup` e o host recebe o aviso "Todos
  saíram; a rodada foi encerrada." (`ctx.toast` para `'host'`).
- **Só as da festa sem quem responder**: `startRound` com origem `party` é recusado quando o único
  jogador da sala é o host que joga ("Ninguém pode responder: só quem escreveu as perguntas está na
  sala.").
- **Recusas** (`GameError`, mensagens em pt-BR, ver [contrato](./contracts/quiz-protocol.md)): fora
  da fase `open`, pausa, índice de pergunta diferente do atual, resposta repetida, quem entrou depois,
  autor da pergunta, alternativa inexistente. A primeira resposta aceita vale; as seguintes não mudam
  nada.
- **Reconexão** (FR-030): a central já mantém o jogador por `REMOVE_AFTER.game` = 5 min com jogo
  ativo (`public/core/api.js`), então o Quiz **não** precisa de `holdsPlayer`. O jogador mantém o id,
  os pontos e a posição; perguntas perdidas ficam sem resposta. Quem sai ou é removido
  (`onPlayerLeave`) sai do placar da rodada.

## Decisão 6 — Identificar o host que joga ("Jogar também")

- **Decisão**: o plugin não sabe qual jogador é o próprio host. O painel do host informa isso por uma
  **ação de host** (`setHostPlayer {playerId | null}`, também aceita dentro de `startRound`), que só o
  host pode enviar (loopback ou chave de host, como toda ação `as: "host"`). Vale **na hora**: se a
  pergunta aberta é da festa e o novo `hostPlayerId` está em `eligible`, ele sai de `eligible` e uma
  resposta já registrada dele é descartada (0 ponto); o antigo `hostPlayerId` não volta a `eligible`
  na pergunta aberta (os aptos ficam congelados até a próxima abertura). Para o cliente do Quiz
  saber o id, o `api` do painel do host ganha o membro opcional `api.hostPlayerId()` (`public/js/host.js`
  repassa o id público do jogador de `public/js/host-player.js`, que ganha o getter `id`). O cliente
  do host compara a cada `update` o id informado com o da visão e reenvia quando muda (o host liga
  "Jogar também" no meio da rodada, sai e volta).
- **Uso**: FR-026 (o autor não pontua nem entra no total de aptos nas perguntas da festa) e a visão
  do jogador do host ("Você escreveu esta pergunta").
- **Alternativas**: (a) marcar no hub o jogador que entrou por uma requisição de host — muda
  `hub.js`, `api.js` e o transporte em processo do app para um caso de um jogo; (b) pedir ao host que
  escolha "quem sou eu" numa lista — atrito e sujeito a erro.

## Decisão 7 — Informação oculta: nada da resposta certa sai do host antes da revelação

- **Decisão**: a pergunta em jogo guarda `order` (permutação das alternativas) e `correctPos`
  (posição exibida da certa) só na memória da instância. As visões de host e jogadores, antes da
  fase `reveal`, levam enunciado, alternativas na ordem sorteada e contadores, **sem** `correct`,
  sem as escolhas dos outros e sem contagem por alternativa. Na `reveal`, a visão passa a ter
  `correct`, o resultado de cada um e, no host, a contagem por alternativa.
- **Perguntas da festa**: chegam ao núcleo só por ação de host (Decisão 9) e ficam fora de qualquer
  visão até a pergunta abrir; a visão do host em `setup` mostra só ids e contagens.
- **Teste** (SC-003): duas instâncias com a mesma semente, diferindo **apenas** na alternativa certa
  de cada pergunta, têm de produzir visões JSON idênticas (host e cada jogador) em todas as fases
  antes de `reveal`; e nenhuma visão nem evento contém texto de pergunta da festa ainda não aberta.
- **Banco no repositório**: o banco é código-fonte de um repositório público, então as respostas do
  banco não são segredo de arquivo; a garantia é de **protocolo** (o que é enviado durante o jogo).
  O cliente do Quiz (`public/games/quiz/`) não importa o banco: um teste confere que o grafo de
  imports do cliente não alcança `public/core/quiz/bank.js`, para a tela de jogo de um jogador pelo
  navegador não o baixar. Isso **não** é segredo: no app, o banco vai dentro do APK de todos os
  aparelhos e a tela Criar sala da central importa o catálogo (`public/core/games/index.js` →
  `quiz.js` → `bank.js`); e o arquivo é servido como qualquer outro de `public/`. A garantia que vale
  é a de protocolo. Justiça na prática: tempo curto, ordem das alternativas sorteada a cada uso e
  300+ perguntas. As perguntas da festa, que são o conteúdo realmente secreto, nunca saem do host
  antes de serem feitas.
- **Alternativa rejeitada**: bloquear o arquivo do banco nos servidores HTTP (Node e Java) — a página
  do host no navegador (host Node) e a tela Criar sala importam o catálogo, que importa o plugin; o
  bloqueio quebraria essas telas e não protege nada que já não esteja no repositório público.

## Decisão 8 — Banco de perguntas: formato, local e regras verificadas por teste

- **Decisão**: um módulo de dados `public/core/quiz/bank.js` (ES module, sem lógica), com
  `CATEGORIES` (id, rótulo) e `QUESTIONS` (linhas compactas `[id, nível, enunciado, certa, errada1,
  errada2, errada3]`). Seis categorias: `gerais` (Conhecimentos gerais), `brasil` (Brasil),
  `ciencias` (Ciências), `geografia` (Geografia), `esportes` (Esportes), `entretenimento`
  (Entretenimento). Ids estáveis `<categoria>-<nnn>`, nunca reaproveitados (pergunta retirada deixa o
  id vago). Formato completo: [contracts/quiz-bank.md](./contracts/quiz-bank.md).
- **Tamanho**: ≥ 300 perguntas (≥ 50 por categoria, com ≥ 10 de cada nível por categoria), ≈ 80 KB;
  carregado só pelo host (em memória), sem internet (princípio I).
- **Verificação automática** (`tests/quiz-bank.test.js`): ids únicos e com prefixo da categoria;
  níveis válidos; enunciado de 1 a 140 caracteres; 4 alternativas de 1 a 60 caracteres, distintas
  pela mesma normalização das perguntas da festa; sem `<`, `>` ou quebras de linha; contagens mínimas
  por categoria e nível; lista de termos proibidos (palavrões e marcadores de conteúdo que muda com o
  tempo: "atual", "atualmente", "hoje em dia", "neste ano", "recorde vigente", "o mais recente" etc.).
- **Verificação manual** (FR-020, não automatizável por completo): revisão pelo projeto de cada lote
  antes do commit, com o checklist de conteúdo do contrato (sem marcas, clubes, obras comerciais,
  pessoas vivas, política partidária ou religião em disputa; resposta única e inequívoca; texto
  próprio). O `quickstart.md` registra a revisão por amostragem do dono.
- **Nível**: guardado para cobertura e futuras opções; nesta versão o sorteio **não** filtra por nível
  (a spec não pede escolha de dificuldade). O sorteio é uniforme entre as perguntas inéditas das
  categorias escolhidas.
- **Alternativas**: JSON em `public/` carregado por `fetch` — o núcleo roda em Node e na WebView, e um
  ES module evita duas formas de carregar; um arquivo por categoria — mais arquivos sem ganho, já que
  o módulo é só dados (pode ser dividido depois sem mudar o formato).

## Decisão 9 — Perguntas da festa: onde ficam e como chegam ao núcleo

- **Decisão**: guardadas só no aparelho do host em `localStorage` com a chave
  `juntaai.quizParty` (prefixo exigido pela constituição), formato
  `{ v: 1, items: [{ id, text, alts: [..2–4], correct }] }`, até **50** perguntas. Os ids são
  gerados no aparelho (`p-` + 8 hex) e mantidos ao editar (a marca "usada nesta sessão" segue a
  pergunta mesmo depois de editada). Um módulo `public/games/quiz/party-store.js` faz a leitura e a
  gravação com `Storage` injetável (testável no Node).
- **Envio ao núcleo**: só ao começar a rodada e só as perguntas que vão ser usadas. O cliente do host
  escolhe até `count` perguntas da festa **inéditas na sessão** (`usedPartyIds` da visão), na ordem do
  editor; se faltarem, avisa antes ("Restam N perguntas da festa inéditas") e, só se o host escolher
  liberar as já usadas, completa com as usadas (as menos recentes primeiro), e as
  envia em lotes de até 5 pela ação `stageParty` (cada requisição fica bem abaixo do limite de corpo
  de 16 KB de `MAX_BODY`/`MAX_BODY_BYTES`; 20 perguntas de 140 + 4 × 60 caracteres acentuados
  passariam de 16 KB numa só); depois envia `startRound` com os ids. O núcleo **revalida** cada
  pergunta (nunca confia no cliente), copia o texto (edições posteriores não afetam a rodada) e
  descarta as preparadas que não entraram na rodada.
- **Validação compartilhada**: `public/core/quiz/party.js` (sem dependências, sem o banco) exporta
  `normalizeAlt`, `validatePartyQuestion` e os limites; é usada pelo editor (mensagens na hora) e
  pelo núcleo (recusa com `GameError`). Normalização para "alternativas repetidas": `trim`, minúsculas,
  `NFD` sem marcas diacríticas e espaços internos colapsados.
- **Texto simples**: o cliente sempre monta o texto com `textContent` (helper `h` de `ui.js`); nada
  de HTML, links ou formatação (FR-025). Caracteres de controle são removidos no núcleo.
- **Alternativas**: (a) aumentar `MAX_BODY` — muda Node e Java por um jogo; (b) guardar as perguntas
  da festa no host Node/servidor — no app o servidor é o próprio aparelho, mas no host Node a página
  do host pode estar em outro navegador; o `localStorage` do painel é o único lugar comum aos dois.

## Decisão 10 — Sorteio, ordem e "sem repetir na sessão"

- **Decisão**: `ctx.session` do Quiz guarda `used` (ids de perguntas do banco e da festa já
  **abertas** nesta sala) e `scoreboard`. Ao começar, o núcleo monta a lista:
  - origem `bank`: amostra uniforme sem reposição entre as inéditas das categorias escolhidas;
  - origem `party`: as perguntas da festa preparadas (até `count`);
  - origem `mix`: as da festa primeiro (até `count`), o restante do banco; a lista final é embaralhada
    (Fisher-Yates com `ctx.random`) em todas as origens;
  - a ordem das alternativas de cada pergunta é sorteada na abertura (mesma para todos, FR-021).
- **Faltam inéditas** (FR-022): a visão do host em `setup` traz `bankAvailable` (inéditas por
  categoria) e `usedPartyIds`, para o cliente avisar **antes** de enviar ("Restam 4 perguntas
  inéditas nessas categorias") com três escolhas: jogar só com as inéditas (`onShortage: 'fewer'`),
  voltar e incluir outras categorias, ou liberar as já usadas (`onShortage: 'repeat'`: completa com
  usadas daquelas categorias, as menos recentes primeiro). Sem `onShortage`, o núcleo recusa
  `startRound` com a mesma mensagem (defesa contra condição de corrida).
- **Perguntas da festa**: seguem a mesma regra (FR-022). O núcleo recusa em `startRound` um id da
  festa já em `used` sem `onShortage: 'repeat'` ("Esta pergunta da festa já foi usada nesta sala.").
  Na origem `mix`, faltando perguntas da festa inéditas, entram só as inéditas e o resto vem do banco
  (sem aviso, pois a quantidade é mantida).
- **Pergunta pulada**: conta como usada (já foi vista). Rodada encerrada no meio: as perguntas que já
  abriram contam como usadas.

## Decisão 11 — Cliente: estrutura, layout, tema e movimento

- **Decisão**: `public/games/quiz/client.js` só escolhe a tela pelo `api.role`; o painel do host em
  `host-panel.js` (opções, editor, pergunta, quem respondeu, placar, pódio), a tela do jogador em
  `player-screen.js`, o editor em `party-editor.js` e o armazenamento em `party-store.js`.
  Seletores com `pickerField` (`/js/picker.js`), confirmações com `confirmDialog` (`/js/ui.js`),
  categorias como botões alternáveis (`aria-pressed`, ≥ 44 px).
- **Texto inteiro sem medir**: tamanho da letra em degraus pelo comprimento (enunciado ≤ 60, ≤ 100,
  ≤ 140 caracteres; alternativa ≤ 30, ≤ 60), com mínimo de 15 px nas alternativas e 17 px no
  enunciado; quebra de palavra normal e `overflow-wrap: anywhere`, sem reticências. Determinístico e
  testável no E2E de layout.
- **Layout** (contrato `specs/005-navegacao-etapas/contracts/layout.md`): retrato com alternativas
  empilhadas; bloco `@media (orientation: landscape) and (max-height: 500px)` com enunciado em cima e
  alternativas em grade 2×2; alturas com `--topbar-h`, `--bottombar-h` e `--ingame-chrome-h`; sem
  `:has()`; pódio/celebração em `document.body`.
- **Cores**: só variáveis do tema (`--card`, `--text`, `--muted`, `--tint-*`, `--tint-*-soft`, `--ok`,
  `--danger`, `--highlight`); nenhuma cor fixa no `style.css` do Quiz (FR-033). `--ok` e `--danger`
  só como borda, ícone ou preenchimento com texto `--text`/escuro de contraste conferido, nunca como cor
  de texto sobre `--bg`/`--card` (no tema claro da 007 ficariam abaixo de 4,5:1; lá o texto usa
  `--ok-text`/`--danger-text`). Se a spec 007 chegar
  antes, usa os nomes de cor do tema que ela documentar no contrato de plugin; senão, os tokens atuais
  da 3.2.2, que a 007 promete manter válidos nos dois temas. Certo/errado sempre com ícone e texto
  ("Certa", "Sua resposta"), além de cor (FR-012).
- **Movimento**: barra de tempo, revelação, subida no placar e pódio só em `transform`/`opacity`,
  dentro de `@media (prefers-reduced-motion: no-preference)` (e da opção "Reduzir animações" da 008,
  se existir); disparados pelos **eventos** `open`, `reveal` e `podium`, nunca pela visão — quem
  reconecta vê o estado atual sem repetir animações (FR-008 da 008). Com movimento reduzido, a barra
  muda por degraus sem transição e o número dos segundos é sempre visível (FR-034).
- **Vibração**: `api.vibrate(15)` ao tocar numa alternativa, antes do envio e sem esperar por ele
  (FR-035).
- **Mascote**: `mascot(cls, pose)` de `/js/icons.js`: "esperando" depois de responder e entre
  perguntas (FR-036); "comemorando" no pódio do host junto ao 1º e no celular de quem ficou em 1º;
  "padrao" para os demais (FR-016).

## Decisão 12 — Cor e posição no catálogo, versão e dependências

- **Cor**: `mint` (sugestão da spec). Ordem no catálogo: o Quiz entra no fim da lista de
  `public/core/games/index.js` no momento da entrega; se jogos irmãos entregues antes ocuparem as
  posições vizinhas com `mint`, troca-se para outra cor livre — o teste de vizinhança existente
  (`tests/catalog-meta.test.js`) decide.
- **Textos do cartão**: `playersLabel` "Para quantos quiserem"; `shortDescription` "Perguntas no
  celular de cada um: acerte rápido para subir no placar." (68 caracteres, uma frase).
- **Versão**: 3.x.0 (definida no release; a 3.3.0 e a 3.4.0 estão reservadas para as features 007 e 008; números previstos em `specs/ROADMAP-007-019.md`), MINOR, com
  `versionCode` maior que o instalado no momento (hoje 3.2.2 / 15), assinada com a chave fixa e
  instalável por cima. Sem mudança de identificadores de rede ou de armazenamento (constituição,
  Restrições Técnicas); a chave nova `juntaai.quizParty` usa o prefixo existente.
- **Dependências**: obrigatórias e já entregues — 003 (placar da sessão via `ctx.session`,
  `ctx.now`, `onPlayerStatus`), 005 (garantias de layout) e 006 (metadados do catálogo, poses do
  mascote, vibração). Opcionais, sem bloqueio — 007 (tema) e 008 (animações).

## Decisão 13 — Computador e níveis de dificuldade

- **Decisão**: não se aplica. O Quiz não tem adversário computador (FR-003; Q1/Q3 da 003), então não
  há algoritmo de IA nem série de taxa de vitória. O nível das perguntas do banco não é uma opção de
  jogo nesta versão (Decisão 8). Os testes de carga usam jogadores simulados (SC-008), não IA.
