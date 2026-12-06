# Research: Damas

Levantamento no código da 3.2.2 (`public/core/match/turn-game.js`, `public/core/match/cpu.js`,
`public/core/games/velha.js`, `public/core/games/index.js`, `public/js/match-ui.js`,
`public/js/host.js` › `optionField`, `public/games/velha/`, `public/css/app.css`, `tests/velha*.js`,
`tests/match-fixtures.js`, `tests/e2e/layout.mjs`) e nas specs
[003](../003-jogos-classicos/spec.md) (FR-015, US4, US8, Clarifications), [006](../006-polimento-central/contracts/central-ui.md),
[007](../007-tema-claro-escuro/spec.md) e [008](../008-animacoes/spec.md).

## Decisão 1 — Tabuleiro: string de 64 casas, coordenadas vistas das brancas

- **Decision**: o tabuleiro é uma string de 64 caracteres, índice `i = fileira * 8 + coluna`, com
  `fileira 0` = fileira 1 (lado das brancas) e `coluna 0` = coluna "a". Casas escuras: `(fileira +
  coluna) % 2 === 0` (a1 é escura; h8 também, então cada jogador tem uma casa escura no canto
  inferior esquerdo). Conteúdo: `.` vazia, `b` pedra branca, `B` dama branca, `p` pedra preta,
  `P` dama preta. Brancas = assento 0, pretas = assento 1. Coordenada legível ("c3") só em textos
  acessíveis, mensagens e testes.
- **Rationale**: string é imutável, barata de copiar e serve direto de chave de posição (repetição e
  tabela de transposição da busca); índices simples facilitam o cliente desenhar e os testes
  descreverem posições. Coordenadas a1–h8 vistas das brancas seguem a premissa da spec.
- **Alternatives considered**: array de objetos `{cor, dama}` (mais legível, mas cópia e chave mais
  caras na busca); 32 casas numeradas 1–32 (notação de damas, mas confusa para o cliente desenhar 8×8
  e para quem testa).

## Decisão 2 — Formato do lance: origem + casas de pouso em ordem

- **Decision**: `move = { from, path }`, com `from` e cada item de `path` índices de casas escuras
  (0–63). Movimento simples: `path` com 1 casa. Captura: uma casa de pouso por peça capturada, na
  ordem. As peças capturadas **não** vão no lance: o motor as deduz (em cada trecho entre dois pousos,
  na mesma diagonal, há exatamente uma peça adversária). O lance aplicado guarda `captured` e
  `promoted` para a visão.
- **Rationale**: é o que a spec diz ("o lance é identificado pelas casas de pouso em ordem"). Com dama
  voadora, origem + pousos determinam as peças puladas sem ambiguidade; sequências que passam pelas
  mesmas casas mas pousam em casas diferentes são lances diferentes, e o cliente só envia quando o
  lance está completo e único.
- **Alternatives considered**: lance com a lista de peças capturadas (redundante e abre espaço para
  inconsistência); lance por índice na lista de lances legais (frágil entre visões e na reconexão).

## Decisão 3 — Geração de lances (as duas variantes)

- **Decision**: o motor gera **lances completos**:
  1. Para cada peça do lado da vez, gera capturas por busca em profundidade: a cada passo, procura nas
     4 diagonais uma peça adversária ainda não pulada neste lance, com casa livre logo depois (pedra e
     dama de uma casa: vizinha imediata; dama voadora: a primeira peça encontrada após casas livres, e
     qualquer casa livre seguinte na mesma diagonal até a próxima peça ou a borda). Peças já puladas
     **continuam ocupando a casa** (bloqueiam a passagem e o pouso) e não podem ser puladas de novo; a
     casa de origem fica livre durante o lance. A sequência só termina quando não há mais captura a
     partir do pouso (folha da busca); prefixos nunca são lances.
  2. Pedra captura para a frente e para trás; promoção só é avaliada no fim (uma pedra que pousa na
     última fileira no meio da sequência continua como pedra e com movimentos de pedra).
  3. Se houver qualquer captura, só capturas são legais. **Oficial**: ficam só as sequências com o
     maior número de peças capturadas (pedra e dama valem o mesmo). **Caseira**: ficam todas as
     sequências completas.
  4. Sem capturas: pedra anda uma casa na diagonal para a frente; dama anda qualquer número de casas
     livres (oficial) ou uma casa (caseira), nas 4 diagonais.
- **Rationale**: FR-007 a FR-014 e US1 cenários 3–9. Gerar lances completos dá ao validador, à busca
  e ao cliente a mesma fonte de verdade (`legalMoves` coerente com `applyMove`, exigido pelo contrato
  `turn-rules.md`).
- **Alternatives considered**: aceitar a captura casa a casa no host (um lance por pouso) — complica
  a vez (o mesmo jogador joga várias vezes), a reconexão no meio do lance e o computador; a spec já
  decidiu que só valem lances enviados completos.

## Decisão 4 — Validação e mensagens de erro

- **Decision**: `applyMove` procura `{from, path}` na lista de lances legais. Quando não acha,
  escolhe a mensagem mais útil, nesta ordem: partida terminada → "A partida já terminou."; fora da vez
  → "Não é a sua vez."; formato inválido ou casa fora do tabuleiro → "Lance inválido."; origem sem
  peça própria → "Escolha uma das suas peças."; há captura e o lance é movimento simples →
  "Captura obrigatória."; o lance é prefixo de uma captura legal → "Continue capturando: a sequência
  ainda não terminou."; (oficial) o lance é uma sequência completa válida, mas captura menos que o
  máximo → "Capture o maior número de peças."; (caseira) dama tentando andar ou capturar à distância
  → "Na regra caseira, a dama anda uma casa por vez."; demais casos → "Esse lance não é permitido.".
- **Rationale**: FR-008, FR-012, FR-023 e US1 cenários 3–4 pedem avisos específicos; a ordem garante
  que o aviso explica a regra que impede o lance.
- **Alternatives considered**: uma mensagem genérica (não atende aos cenários de aceite).

## Decisão 5 — Fim de partida e empates automáticos dentro das regras

- **Decision**: o estado guarda três apoios, todos atualizados por `applyMove`:
  - `seen`: contagem das posições (`tabuleiro + lado da vez`) desde o último lance irreversível
    (movimento de pedra ou captura), já que posições anteriores a ele nunca mais se repetem. A posição
    inicial conta como primeira ocorrência. Terceira ocorrência → empate "repetição".
  - `kingMoves`: meio-lances seguidos só de dama sem captura; zera em movimento de pedra ou captura.
    Ao chegar a **40** (20 de cada jogador) → empate "20 lances de damas".
  - `endgame`: meio-lances desde que a posição entrou (ou mudou de material dentro) da configuração
    "sem pedras; um lado com exatamente 1 dama e o outro com 1 ou 2 damas". Ao chegar a **10** (5 de
    cada jogador) → empate "final de damas". Fora da configuração, `null`.
  
  `outcome(state)`, nesta ordem: lado da vez sem peças → vitória do outro ("sem peças"); sem lances →
  vitória do outro ("sem lances"); repetição, 20 lances, final de damas → empate. Vitória e empate
  usam os motivos da base (`win`, `draw`) com a causa em `detail.cause`.
- **Rationale**: FR-015 a FR-017 e as premissas da spec (contagem por jogador, empates automáticos,
  iguais nas duas variantes). Guardar os apoios no estado mantém `applyMove` puro e a reconexão
  trivial; zerar `seen` em lance irreversível mantém o estado pequeno.
- **Término garantido (SC-009)**: entre dois lances irreversíveis há no máximo 39 meio-lances de dama
  antes do empate por 20 lances; lances irreversíveis são finitos (cada pedra avança no máximo 7
  fileiras: ≤ 168 movimentos de pedra; ≤ 23 capturas). Logo toda partida termina em menos de ~7 700
  meio-lances; na prática, a repetição e o final de damas a encerram bem antes. Os testes usam um teto
  de 1 000 meio-lances como alarme.
- **Alternatives considered**: empates por reivindicação (a spec decidiu automáticos); contar o final
  de damas só a partir da primeira entrada na configuração, sem recomeçar quando há captura dentro
  dela (recomeçar é mais justo: 2×1 que vira 1×1 ganha mais 5 lances de cada, como pede "após mais 5
  lances").

## Decisão 6 — Proposta de empate como extensão opcional da base

- **Decision**: a base (`turn-game.js`) ganha a proposta de empate, ligada só quando o módulo de
  regras declara `drawOffer: true`. Ações do jogador `offerDraw {table}` (na sua vez, mesa `pvp` em
  andamento, sem pedido pendente e sem bloqueio) e `answerDraw {table, accept}` (só o adversário).
  O pedido fica em `match.drawOffer = {seat}`; aceitar encerra com `{winner: null, reason: 'draw',
  detail: {cause: 'acordo'}}`; recusar (ou o adversário fazer um lance) limpa o pedido e bloqueia nova
  proposta de quem propôs até ele fazer outro lance (`match.drawBlocked`). O proponente ainda faz o
  seu lance normalmente; o pedido continua até o adversário responder ou jogar. Mesas `cpu` e `demo`
  recusam ("Contra o computador não há proposta de empate."). Jogos sem `drawOffer` recusam a ação
  ("Este jogo não tem proposta de empate.") e a visão deles não muda. Detalhes:
  [contracts/draw-offer.md](./contracts/draw-offer.md).
- **Rationale**: FR-018 e FR-028 (recurso novo opcional, reaproveitável pelo Xadrez). A resposta
  acontece fora da vez de quem responde, o que o contrato de regras (`applyMove` só na vez) não
  comporta; a base já tem o ponto único de fim de partida (`finish`) e o placar.
- **Alternatives considered**: proposta como "lance especial" nas regras (quebra a regra de vez da
  base e conta como jogada no histórico); proposta só no cliente (não é autoritativa e se perde na
  reconexão).

## Decisão 7 — Lances legais na visão; cliente sem regras

- **Decision**: `viewFor(state, seat)` inclui `moves` (lista de `{from, path, captured, promotes}`) **só** para o
  assento da vez; a visão pública e a do outro assento têm `moves: []`. O cliente usa essa lista para
  destacar peças jogáveis, destinos e pousos, e para saber quando o lance está completo
  (`public/games/damas/selection.js`, funções puras). A visão também traz `variant`, `lastMove`,
  `counters` e `mustCapture`.
- **Rationale**: princípio I (o host decide) e uma única implementação das regras; o tamanho é pequeno
  (raramente mais de 20 lances). Espectadores não precisam dos lances (e não veem seleção, Edge Cases).
- **Alternatives considered**: o cliente importar `damas-engine.js` (duplica o cálculo no aparelho do
  jogador e pode divergir se versões diferentes se misturarem na sala).

## Decisão 8 — Seleção, prévia e confirmação

- **Decision**: máquina de estados só no cliente: `idle` → toca peça jogável → `picking` (pousos
  possíveis destacados; peças já puladas marcadas) → toca pousos em ordem; quando o caminho tocado é
  um lance completo e é o único lance com esse começo (Edge Case de sequências ambíguas) →
  `preview` (se casa < 44 px) ou envio direto (se casa ≥ 44 px). Na prévia, a peça aparece no destino,
  as capturadas marcadas, e os botões "Confirmar" e "Cancelar" (≥ 44 px) ficam junto do tabuleiro.
  Tocar outra peça jogável troca a seleção; "Cancelar" volta a `idle`. O tamanho da casa é medido
  (`getBoundingClientRect().width / 8`) ao montar e a cada mudança de tamanho (`ResizeObserver`, com
  `resize` como reserva); `needsConfirm(px) = px < 44`. Seleção e prévia são descartadas a cada visão
  nova que mude a mesa, o tabuleiro ou a vez, e na reconexão.
- **Rationale**: FR-020, FR-021, US5 cenários 2–3 e a exceção ao toque de 44 px (Complexity
  Tracking). Medir em tempo de execução cobre retrato, paisagem, tablet e "Jogar também" do host.
- **Alternatives considered**: sempre confirmar (pesa a partida em tablet; a spec pede envio direto
  com casas ≥ 44 px); ampliar a região tocada (mais gestos e mais difícil de testar).

## Decisão 9 — Orientação, cores dos lados e revanche

- **Decision**: `seatLabels: ['Brancas', 'Pretas']`; o assento 0 (brancas) sempre começa (`init`).
  O sorteio de cores na primeira partida e a inversão na revanche já são feitos pela base
  (`drawSeats`, `rotateSeats`), sem código novo. O cliente desenha com as próprias peças embaixo
  (`mySeat === 1` gira o tabuleiro 180°); espectadores, host e demonstração veem as brancas embaixo.
- **Rationale**: FR-004 a FR-006 e o modelo de assentos da 003 (o assento 0 começa; a revanche troca
  de assento).
- **Alternatives considered**: cor como campo do estado independente do assento (duplicaria o que a
  base já faz).

## Decisão 10 — Variante como opção do jogo

- **Decision**: `meta.options = [{ key: 'variant', label: 'Regra', type: 'select', default: 'oficial',
  choices: [{ value: 'oficial', label: 'Oficial', description: 'Dama voadora e captura da maior
  quantidade.' }, { value: 'caseira', label: 'Caseira', description: 'Dama anda uma casa e você escolhe
  a captura.' }] }]`. A central já normaliza `options` e o painel do host já desenha `select` com o
  seletor da marca (`optionField` → `pickerField`, que mostra `description`). `init(options)` grava
  `variant` no estado; valor desconhecido vira `oficial`. A visão leva `variant` e o cliente mostra o
  selo "Regra oficial" / "Regra caseira" no cartão da mesa; `howTo(options)` muda por variante.
- **Rationale**: FR-002 e FR-003; nada novo na central; a variante vale para todas as mesas até o jogo
  ser encerrado (premissa da spec).
- **Alternatives considered**: escolher a variante por mesa (contraria a decisão do dono: "à escolha
  do host ao iniciar").

## Decisão 11 — Computador: negamax alfa-beta com orçamento de nós

- **Decision** (`damas-ai.js`, `ai.choose(state, seat, level, random)`, síncrono):
  - **Avaliação** (pontos, do ponto de vista de quem joga): pedra 100; dama 300 na oficial (voadora)
    e 200 na caseira; avanço da pedra +4 por fileira; (só difícil) guarda da primeira fileira +12 por
    pedra enquanto o adversário tiver pedras, centro (colunas c–f, fileiras 3–6) +3 e, com vantagem
    de material, bônus de troca proporcional a (24 − peças no tabuleiro). Sem lances: −10 000 + ply.
    Empates das regras (repetição, 20 lances, final de damas) valem 0 dentro da busca, usando os mesmos
    contadores do motor.
  - **Busca**: negamax com poda alfa-beta sobre os lances completos do motor; ordenação: mais capturas,
    promoção, depois centro; extensão de 1 ply quando só há um lance legal (máx. 4 por linha);
    tabela de transposição (só difícil), criada a cada chamada.
  - **Níveis**: **fácil** — profundidade 1 com avaliação simples (material + avanço) e, em 40% das
    vezes, um lance legal sorteado; **médio** — profundidade fixa 4, avaliação simples, sorteio entre
    lances a até 10 pontos do melhor, orçamento de 20 000 nós; **difícil** — aprofundamento iterativo
    (profundidade 1 até 12) com avaliação completa, até o orçamento de 60 000 nós; usa o melhor lance
    da última profundidade completa e sorteia só entre lances de mesmo valor.
  - **Determinismo**: o orçamento é em nós visitados, não em tempo; todo sorteio usa o `random`
    recebido. Os orçamentos acima são valores iniciais, calibrados na implementação (tempo e ordem dos
    níveis) e fixados como constantes exportadas usadas pelos testes.
  - **Informação**: as Damas não têm informação oculta; o computador lê o estado (tabuleiro, vez,
    variante e os contadores `seen`, `kingMoves`, `endgame`), que só registra o que todos na mesa
    viram (a posição e o histórico da partida). Isso atende ao `turn-rules.md` da 003 (jogos sem
    informação oculta podem expor o próprio estado) e ao FR-029; sem `seen` a busca não saberia
    tratar a repetição como empate (correção da análise: a versão anterior dizia "só `viewFor`", o
    que contradizia o uso de `drawCause`).
  - **Sem lance legal**: devolve `null` (a partida já terminou por "sem lances").
- **Rationale**: FR-029; damas têm fator de ramificação baixo (captura obrigatória) e alfa-beta com
  profundidade moderada já joga bem; orçamento de nós mantém o tempo previsível no aparelho e os testes
  reproduzíveis com semente fixa. A base chama `choose` depois do atraso natural (400–900 ms), então a
  busca tem ≤ 1 s no aparelho de referência; a meta de ≤ 250 ms por lance no Node dos testes dá margem
  para um celular ~4× mais lento.
- **Alternatives considered**: busca limitada por relógio (não reproduzível; a regra não recebe
  relógio); busca assíncrona em partes com `Promise` (o contrato permite, mas exige temporizador nas
  regras, que só recebem `random`); Monte Carlo (mais lento para a mesma força em damas).

## Decisão 12 — Como medir a ordem dos níveis nos testes

- **Decision**: `tests/damas-ai.test.js` roda, para cada variante, as séries **difícil × médio** e
  **médio × fácil** com semente fixa (`seeded` de `tests/match-fixtures.js`). Em cada partida os
  níveis trocam de cor (cada um começa metade das vezes) e os 2 primeiros lances de cada lado são
  sorteados entre os legais com a semente, para variar as aberturas. Conta vitórias por nível, empates
  e partidas decididas; aceita se o nível mais forte vence **≥ 70% das partidas decididas** e se ao
  menos 25% das partidas foram decididas (garante que a medida existe; diferente do Jogo da Velha, em
  que empatar com jogo perfeito é o esperado). Em todas as partidas confere: só lances legais
  (`legalMoves`), tempo máximo por `choose` ≤ 250 ms no Node, término antes de 1 000 meio-lances.
  - **Série curta** (sempre no `npm test`): N = 12 partidas por par e por variante (48 partidas), para
    o `npm test` continuar rápido; serve de regressão determinística.
  - **Série longa** (antes do release, `JUNTAAI_SERIE_LONGA=1`): N = 100 por par e por variante (400
    partidas); é a medida oficial de SC-004, com o resultado registrado na tarefa de validação.
- **Rationale**: FR-029, SC-003, SC-004, SC-009 e a regra de ≥ 70% das decididas da 003 (FR-010c). A
  semente fixa torna o resultado reproduzível; a série longa dá significância sem pesar o `npm test`.
- **Alternatives considered**: só a série longa (o `npm test` ficaria lento demais); série sem variar
  aberturas (partidas repetidas entre níveis determinísticos medem pouco).

## Decisão 13 — Cores só do tema e contraste

- **Decision**: `public/games/damas/style.css` não tem nenhum valor de cor literal (hex, `rgb()`,
  nomes de cor). Ele define variáveis próprias do tabuleiro no seletor `.damas-board`
  (`--damas-sq-light`, `--damas-sq-dark`, `--damas-piece-a`, `--damas-ring-a`, `--damas-piece-b`,
  `--damas-ring-b`, `--damas-crown`, `--damas-select`, `--damas-target`, `--damas-last`,
  `--damas-captured`), todas apontando para tokens da folha comum. Sem a 007: casas claras
  `var(--card-2)`, escuras `var(--bg-2)`, peça branca `var(--cream)` com contorno `var(--navy)`, peça
  preta `var(--navy)` com contorno `var(--cream)`, coroa `var(--sun)`, seleção `var(--sun)`, destinos
  `var(--highlight)`, último lance `var(--accent)`, capturadas `var(--danger)`. Com a 007, o mesmo
  bloco passa a apontar para os tokens de peças/lados e de estados de jogo dela, num único lugar. O
  contraste de peça contra casa é garantido pelo contorno (creme × marinho ≈ 15:1), o que funciona nos
  dois temas; a dama tem a coroa além da cor (FR-025). Um teste lê o CSS e falha se houver cor literal.
- **Rationale**: FR-025, SC-007, FR-020/FR-021 da 007 ("nenhuma cor fixa fora da lista central") e a
  premissa de não bloquear na 007.
- **Alternatives considered**: cores literais no jogo (proibido pela 007); esperar a 007 (a spec decidiu
  não bloquear).

## Decisão 14 — Animações: movimentos nomeados da 008 ou CSS curto

- **Decision**: o cliente anima só o **lance novo** (o `lastMove` mudou depois da primeira pintura da
  mesa): a peça desliza pela sequência de pousos (até 400 ms no total, proporcional ao caminho), as
  capturadas somem ao fim, a promoção tem um destaque curto. Se a 008 tiver chegado, usa os movimentos
  nomeados dela ("deslocar peça", "capturar", "destacar") e respeita também o "Reduzir animações" do
  app; se não, usa transições CSS (`transform`/`opacity`) dentro de
  `@media (prefers-reduced-motion: no-preference)`. Primeira pintura, troca de mesa e reconexão não
  animam (sem "replay"); uma visão nova no meio da animação a termina no estado atual. O destaque do
  último lance é estático e continua com movimento reduzido.
- **Rationale**: FR-026, SC-008, regras da 008 (FR-003 a FR-008, FR-031) e regra atual do app.
- **Alternatives considered**: animar no servidor por eventos `moved` (a visão já traz `lastMove`;
  eventos se perdem na reconexão).

## Decisão 15 — Resultado com motivo no `match-ui.js`

- **Decision**: `createMatchUI(root, api, { createBoard, texts })` ganha o gancho **opcional**
  `texts.outcome(table, mySeat) → string | null`, lido dentro da função já exportada
  `outcomeText(table, mySeat, texts)` de `public/js/match-ui.js`. Quando devolve texto, ele substitui o texto padrão
  do resultado; com `null`, vale o padrão atual. As Damas montam: "Você venceu: as pretas ficaram sem
  peças.", "Empate por repetição.", "Empate: 20 lances seguidos só de damas.", "Empate: final de
  damas.", "Empate por acordo.". Desistência, abandono, reivindicação e "sem resultado" continuam com
  os textos da base.
- **Rationale**: FR-019; hoje `outcomeText` só aceita `texts.draw` fixo; o gancho é retrocompatível
  (Jogo da Velha não o usa).
- **Alternatives considered**: novos motivos na lista `REASONS` da base (mudaria o placar e a fila do
  "quem ganha fica", que só entendem `win`/`draw`).

## Decisão 16 — Acessibilidade

- **Decision**: tabuleiro como grupo rotulado ("Tabuleiro de Damas") de botões só nas casas escuras;
  cada botão diz coordenada e conteúdo ("c3, pedra branca", "f6, dama preta, pode jogar", "d4,
  destino"); as casas claras são decorativas (`aria-hidden`). Uma região `aria-live="polite"` anuncia
  o último lance ("Brancas: c3 para d4"; "Pretas: e5 captura em c3 e a5, vira dama") e o contador de
  empate quando muda de faixa. Botões Confirmar/Cancelar com texto.
- **Rationale**: FR-027 e o padrão do Jogo da Velha (grupo de botões, sem papel `grid`, que exigiria
  navegação por setas).

## Decisão 17 — Catálogo

- **Decision**: `meta = { id: 'damas', name: 'Damas', icon: '⚪', description: 'Damas no tabuleiro
  8×8, na regra oficial ou caseira. Mesas simultâneas, escolha do host ou quem ganha fica, e
  computador em três níveis.', minPlayers: 1, maxPlayers: 200, playersLabel: 'Em duplas por mesa ou
  contra o computador', shortDescription: 'Damas 8×8 na regra oficial ou caseira, com computador.',
  color: 'cream', options: [variant] }`; `icon.svg` própria (duas peças com coroa, nas cores da
  paleta). Registro em `index.js` na ordem de entrega (depois da Forca). `cream` porque os vizinhos
  conhecidos usam `sun` (Bingo), `orange` (Jogo da Velha) e `mint` (sugerida em 009, 010 e 012); se a
  ordem final do catálogo puser outro `cream` ao lado, a cor é trocada na implementação (regra da 006).
- **Rationale**: FR-001 e contrato `game-plugin.md` (campos opcionais da 006).

## Decisão 18 — Desempenho e tamanho da visão

- **Decision**: sem otimização especial no host: a visão de uma mesa tem o tabuleiro (64 caracteres),
  `lastMove`, `counters` e, só para quem está na vez, `moves`; fica abaixo de 4 KB. A geração de lances
  de uma posição custa menos de 1 ms. A busca do computador é síncrona e limitada pelo orçamento de
  nós (Decisão 11), então várias mesas contra o computador não seguram o laço do host por mais que uma
  busca de cada vez. Meta SC-002 (< 1 s) conferida no teste de carga existente (`match-load`) não
  precisa mudar; o E2E mede o lance entre aparelhos.

## Decisão 19 — Versão e dependências

- **Decision**: versão **3.x.0 (definida no release)**, MINOR por trazer um jogo novo; código de versão
  maior que o da versão instalada anterior; assinada com a chave fixa (P18). Mudam
  `android/app/build.gradle`, `package.json`, `package-lock.json` e `public/core/api.js`, como nas
  entregas anteriores. Dependências: 003 (base) e 006 (metadados), prontas; 007 e 008 opcionais (Decisões
  13 e 14). Se 007/008 chegarem depois das Damas, a adaptação é só no `style.css` (bloco de variáveis) e
  no ponto de animação do `client.js`, sem mudar regras nem protocolo.

## Decisão 20 — Exceção ao toque de 44 px

- **Decision**: aplicar a exceção já prevista na 003 só ao tabuleiro, com selecionar e confirmar
  (Decisão 8), e justificá-la em Complexity Tracking do plano. Controles fora do tabuleiro (Confirmar,
  Cancelar, Propor empate, Desistir, Revanche, Como jogar) mantêm ≥ 44 px, conferidos no E2E.
- **Rationale**: princípio II e decisão 8 da pesquisa da 003 ("a exceção será justificada no plano dos
  jogos de 8×8 em diante").
