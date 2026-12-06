# Implementation Plan: Xadrez

**Branch**: `019-xadrez` (trabalho direto na `main`, como nas features anteriores) | **Date**: 2026-12-06 |
**Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/019-xadrez/spec.md`

## Summary

Último jogo da ordem de entrega da [spec 003](../003-jogos-classicos/spec.md) (pendência P9), sobre a
base de partidas da 3.1.0, sem mudar o comportamento dos outros jogos:

- **Regras no núcleo**, em três módulos puros: motor (`xadrez-engine.js`: tabuleiro 0x88, geração de
  lances com roque, *en passant* e promoção, legalidade por "fazer e conferir o rei", xeque, chave de
  posição, material insuficiente, notação algébrica em português, contagem de lances para os testes de
  profundidade), computador (`xadrez-ai.js`) e o módulo de regras do contrato
  [turn-rules](../003-jogos-classicos/contracts/turn-rules.md) (`xadrez.js`: `rules`, `meta`, `create`).
- **Lance** `{from, to, promo?}` com casas no formato `"e2"`; a **reivindicação de empate** é um lance
  especial do jogador da vez (`{claim: 'repeticao' | 'cinquenta'}`), validado pelas regras. A visão de
  quem está na vez traz os destinos legais e os destinos recusados com o motivo, para o cliente só
  destacar e avisar (o cliente não reimplementa regra).
- **Empates automáticos** (afogamento, material insuficiente nos 4 casos, quinta repetição, 75 lances)
  dentro das regras, avaliados **depois** do xeque-mate; contagens visíveis quando faltam ≤ 10 lances.
- **Três extensões opcionais e retrocompatíveis da base** ([contracts/base-extensions.md](./contracts/base-extensions.md)):
  (1) **relógio** decidido pelo host (`rules.clock`), que só vale em mesas entre pessoas;
  (2) **tempo do computador por nível** (`rules.ai.limitMs(level)`, 5 s no difícil) com prazo de
  parede e cancelamento passados à IA; (3) **proposta de empate** e **texto do resultado com motivo**,
  reaproveitados da [013-damas](../013-damas/plan.md) se ela chegar antes (senão, trazidos aqui com o
  mesmo contrato, sem mudança; a proposta só na vez já é regra da 013).
- **Computador** próprio, em três níveis: avaliação de material + tabelas de posição escritas pelo
  projeto; negamax alfa-beta com aprofundamento iterativo, busca de capturas, ordenação MVV-LVA,
  lances "matadores" e tabela de transposição; **orçamento de nós** por nível (determinístico nos
  testes). A busca roda **em partes** (fatias de ~25 ms) para o host continuar atendendo as outras mesas
  enquanto o difícil pensa até 5 s.
- **Cliente** `public/games/xadrez/`: tabuleiro 8×8 com as próprias peças embaixo (brancas embaixo para
  espectadores e host), peças em SVG desenhadas pelo projeto, **prévia + "Confirmar"** quando a casa
  mede menos de 44 px, escolha de promoção em 4 botões ≥ 44 px, relógios, peças capturadas, lista de
  lances recolhível, só cores do tema, animações da 008 (ou CSS curto) e leitor de tela.
- **Versão**: **3.x.0 (definida no release)**, MINOR, com `versionCode` maior que o instalado e a chave
  fixa; nenhum identificador de rede ou armazenamento muda.

**Dependências**:

- **Obrigatórias (já entregues)**: [003](../003-jogos-classicos/plan.md) (base de partidas, 3.1.0) e
  [006](../006-polimento-central/plan.md) (metadados do catálogo, poses do mascote, `haptic()`, 3.2.2).
- **Irmãs que não bloqueiam**: [007-tema-claro-escuro](../007-tema-claro-escuro/spec.md) (tokens de cor
  nos dois temas e teste de cores fixas), [008-animacoes](../008-animacoes/plan.md) (movimentos
  nomeados "deslocar peça", "capturar", "destacar" e "Reduzir animações") e
  [013-damas](../013-damas/plan.md) (proposta de empate, `texts.outcome`, `drawOfferUi`, padrão
  `selection.js`; os tokens de tabuleiro da 013 são variáveis locais `--damas-*`, não reaproveitadas). [009-quatro-em-linha](../009-quatro-em-linha/plan.md) traz `texts.win`, que o Xadrez
  não precisa se `texts.outcome` existir. Se alguma não tiver chegado quando a implementação começar,
  o Xadrez traz a parte que usa, com o mesmo contrato (research, Decisões 8, 17, 18 e 21).

## Technical Context

**Language/Version**: JavaScript ES2020 (módulos ES, sem build) no núcleo e no cliente; HTML/CSS/SVG;
Node.js ≥ 20 para testes e host desktop (≥ 24 só para gerar o APK com o Capacitor CLI). Nada muda no
Java do plugin Android (só a versão no Gradle).

**Primary Dependencies**: nenhuma nova. Motor, busca, avaliação e arte das peças são do projeto;
nenhum motor de terceiros (FR-040; research, Decisão 23). Capacitor 9.1 só no build.

**Storage**: memória do host enquanto a sala existe (estado na Mesa da base; placar em `ctx.session`).
Nenhuma chave local nova; `juntaai.lastGame` (006) passa a poder guardar `xadrez`.

**Testing**: `node --test` — motor (`xadrez-engine.test.js`: posições preparadas de cada regra),
contagem de lances (`xadrez-perft.test.js`: 6 posições de referência até profundidade 4, SC-002),
regras do contrato (`xadrez.test.js`: fim de partida, empates, reivindicação, visão, notação, textos
acessíveis), computador (`xadrez-ai.test.js`: legalidade, táticas, determinismo, orçamento, prazo,
cancelamento, término), integração com a base (`xadrez-match.test.js`), relógio na base
(`match-clock.test.js`), executor do computador (`match-cpu.test.js`), seleção do cliente
(`xadrez-selection.test.js`), contraste dos tokens de tabuleiro (`xadrez-theme.test.js`), `match-ui`
(`formatClock`, `texts.outcome`) e catálogo. **Séries entre
níveis** em `tests/xadrez-series.mjs` (fora do `npm test` por durarem minutos; obrigatórias antes do
release e a cada mudança na IA). E2E de layout `tests/e2e/layout.mjs` (Playwright, fora do
`npm test`); emulador; medição no aparelho host de referência; 2 aparelhos reais (SC-013).

**Target Platform**: app Android 8+ (host e jogador, WebView) e navegadores móveis (jogador); host
desktop Node opcional.

**Project Type**: app móvel híbrido (Capacitor) + núcleo web compartilhado.

**Performance Goals**: lance visível nos outros aparelhos em < 1 s (SC-003); computador em ≤ 2 s
(fácil, médio) e ≤ 5 s (difícil) no aparelho host de referência, **contando** o atraso natural de
400–900 ms da base (SC-004); fatias de busca ≤ 25 ms, para que ações de outras mesas esperem no máximo
uma fatia (SC-006); geração de lances legais de uma posição < 0,2 ms no Node; contagem de profundidade
4 das 6 posições < 30 s no computador de desenvolvimento; visão de uma mesa < 8 KB; relógio exibido a
≤ 1 s do host (SC-007).

**Constraints**: offline/LAN; host autoritativo (inclusive o relógio); 320 px a tablet e paisagem
baixa (faixa da 005) com o tabuleiro inteiro; controles fora do tabuleiro ≥ 44 px; casas < 44 px só
com selecionar e confirmar (exceção justificada em Complexity Tracking); contraste ≥ 3:1 entre peças e
casas e entre as duas cores de peça, ≥ 4,5:1 nos textos, nos dois temas; nenhuma cor fixa no CSS/JS do
jogo; animações só em `transform`/`opacity` e desligadas com "reduzir movimento"; núcleo sem APIs
exclusivas do Node; `ai.choose` determinístico dado o `random` quando sem prazo de parede.

**Scale/Scope**: 1 jogo novo (3 módulos de núcleo + cliente com 3 módulos, folha de estilo e ícone),
3 extensões opcionais na base (`turn-game.js`, `cpu.js`, `match-ui.js`), tokens de tabuleiro em
`app.css`; até 8+ jogadores em várias mesas, com várias mesas contra o computador ao mesmo tempo.

Não há itens "NEEDS CLARIFICATION": todas as decisões estão em [research.md](./research.md).

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.* Constituição JuntaAí v1.2.0.

| Princípio | Atendimento | Situação |
| --- | --- | --- |
| I. Host local autoritativo | Todo lance, reivindicação, proposta e desistência é validado no host (`rules.applyMove` e ações da base); o relógio é do host (tempo restante calculado com `ctx.now()`, fim por tempo decidido por um timer do host e conferido a cada ação); IA e sorteio de cores rodam no host com `ctx.random`; seleção, prévia e escolha de promoção ficam só no cliente e nada vale antes do envio. | ✅ |
| II. Mobile-first, 320 px, toque ≥ 44 px | Tabuleiro inteiro de 320 px a tablet e em paisagem baixa; controles fora dele (Confirmar, Cancelar, promoção, reivindicar, propor empate, desistir, lista de lances) ≥ 44 px; casas < 44 px com prévia e "Confirmar" (exceção prevista na 003 e justificada abaixo); reconexão de 5 min da base preserva partida, relógio e pedido de empate. | ✅ (exceção justificada) |
| III. Jogos como plugins | Regras em `public/core/games/xadrez*.js` + cliente em `public/games/xadrez/`; registro em `index.js`. Relógio, tempo do computador por nível, proposta de empate e texto do resultado são **opcionais** na base: sem eles, Bingo, Jogo da Velha e os demais jogos ficam idênticos (testes de regressão). | ✅ |
| IV. Sem dependências de runtime | Motor, busca e arte próprios; nenhum motor de terceiros; busca em partes com `setTimeout`/`MessageChannel` (comuns ao navegador e ao Node); nada novo no `package.json`. | ✅ |
| V. Conteúdo neutro e livre | Nome genérico "Xadrez"; peças, tabuleiro e ícone desenhados em SVG/CSS pelo projeto (sem fontes de xadrez nem imagens de terceiros); "Como jogar" e tabelas de avaliação escritos pelo projeto; os valores de contagem de lances (SC-002) são fatos numéricos públicos usados só nos testes. | ✅ |
| VI. Testes automatizados | Regras (SC-001, SC-002), empates, relógio, IA (SC-004, SC-005, SC-012), integração com a base e seleção cobertos por `node --test`; séries completas no `xadrez-series.mjs` antes do release. | ✅ |
| Identidade (chaves/IDs) | Nenhuma chave local nova; `applicationId`, NSD e `/api/room` inalterados; id do jogo `xadrez`; versão MINOR. | ✅ |

**Resultado**: PASS, com a exceção de toque registrada em Complexity Tracking.

*Reavaliação pós-design*: PASS — [data-model.md](./data-model.md) e [contracts/](./contracts/) mantêm o
host como única fonte do estado e do tempo, não acrescentam dependências e só estendem a base com
membros opcionais; a busca em partes evita que o computador segure o laço do host (FR-039).

## Project Structure

### Documentation (this feature)

```text
specs/019-xadrez/
├── spec.md
├── plan.md                    # este arquivo
├── research.md                # Fase 0
├── data-model.md              # Fase 1
├── quickstart.md              # Fase 1
├── contracts/
│   ├── xadrez-rules.md        # módulo de regras: estado, lance, erros, resultado, visão, IA, meta
│   ├── base-extensions.md     # relógio, tempo do computador por nível, proposta de empate, texto do resultado
│   └── xadrez-ui.md           # cliente: orientação, seleção/confirmação, promoção, relógios, tema, movimento, a11y
├── checklists/requirements.md
└── tasks.md                   # /speckit-tasks (próximo passo)
```

### Source Code (repository root)

```text
public/core/
├── games/
│   ├── xadrez-engine.js     # NOVO — 0x88, FEN (positionFrom/toFen, só testes e IA), geração de
│   │                        #   lances (pseudo e legais), make/unmake, ataque, xeque, roque, en
│   │                        #   passant, promoção, chave de posição (com en passant "real"),
│   │                        #   Zobrist de 52 bits, material insuficiente, SAN em português, perft
│   ├── xadrez-ai.js         # NOVO — avaliação, negamax alfa-beta + quiescência, aprofundamento
│   │                        #   iterativo, TT, killers, MVV-LVA, orçamentos por nível, busca em partes
│   │                        #   (runSliced/runSync), prazo de parede, cancelamento, benchmark()
│   ├── xadrez.js            # NOVO — rules (turn-rules + clock + drawOffer + ai.limitMs), meta
│   │                        #   (opção relógio, textos, cor), howTo(options), textos acessíveis
│   │                        #   (squareLabel, moveAnnouncement), create = createTurnBasedGame(...)
│   └── index.js             # registra `xadrez` por último na grade
└── match/
    ├── turn-game.js         # relógio OPCIONAL (rules.clock): match.clock, timer de fim por tempo,
    │                        #   conferência a cada ação, `clock` na visão da mesa, só em mesas pvp;
    │                        #   repassa { timeLimitMs, signal } à IA; proposta de empate opcional
    │                        #   idêntica à da 013 (só se ela ainda não a trouxe)
    └── cpu.js               # limite por nível (rules.ai.limitMs), opts para ai.choose, cancelamento
                             #   (`answer.cancel?.()`) ao cancelar a mesa; padrão 2 s inalterado

public/js/
└── match-ui.js              # relógios nos assentos quando a visão traz `clock` (formatClock puro,
                             #   destaque dos 30 s com ícone, décimos nos 10 s); proposta de empate
                             #   e `texts.outcome` (se a 013 ainda não os trouxe)

public/css/app.css           # SÓ SE a 007 não tiver chegado: nomes da 007 que faltarem no bloco de reserva (ou reuso dos da
                             #   007); estilos do relógio e do pedido de empate (tokens)

public/games/xadrez/         # NOVO — cliente
├── client.js                # createMatchUI + createBoard: 64 casas orientadas, destaques, prévia
│                            #   e Confirmar/Cancelar, promoção, reivindicar, contagens 50/75, lista
│                            #   de lances, capturadas, anúncios aria-live, animação do lance novo
├── selection.js             # NOVO — funções puras: orientação, estado da seleção, needsConfirm(px),
│                            #   lance completo, rótulos (testadas em Node)
├── pieces.js                # NOVO — desenho SVG das 6 peças (caminhos do projeto, sem cor; as cores
│                            #   vêm do CSS por classe)
├── style.css                # só variáveis do tema; tabuleiro que "vaza" o cartão em telas estreitas;
│                            #   paisagem baixa; animação local sob prefers-reduced-motion: no-preference
└── icon.svg                 # arte própria do cartão da central

tests/
├── xadrez-engine.test.js    # NOVO — movimentos, cravada, xeque, roque (cada condição), en passant
│                            #   (no lance certo e fora), promoção (4 peças, com captura), SAN, FEN
├── xadrez-perft.test.js     # NOVO — 6 posições de referência, profundidade 1 a 4 (SC-002)
├── xadrez.test.js           # NOVO — contrato de regras: mate, afogamento, 4 casos de material,
│                            #   repetição 3/5 (com roque/en passant), 50/75, mate no 75º, reivindicação,
│                            #   recusas e mensagens, legalMoves × applyMove, viewFor, howTo, a11y
├── xadrez-ai.test.js        # NOVO — legalidade, táticas, determinismo, orçamento, prazo, cancelamento,
│                            #   não reivindica, término (smoke de partidas curtas)
├── xadrez-series.mjs        # NOVO, fora do `npm test` — séries entre níveis (SC-005, SC-012) e
│                            #   tempo máximo por nível
├── xadrez-selection.test.js # NOVO — seleção, prévia, promoção, limiar de 44 px, orientação
├── xadrez-theme.test.js     # NOVO — contraste peça × casa, peça × peça e textos nos tokens de
│                            #   tabuleiro (nos dois temas, se a 007 existir); sem cor literal no jogo
├── xadrez-match.test.js     # NOVO — com a base: 3 modos, cores sorteadas, revanche inverte, mesa cpu
│                            #   sem relógio, demo fora do placar, proposta de empate só na vez e
│                            #   proibida contra o computador, reconexão com relógio correndo
├── match-clock.test.js      # NOVO — relógio na base com o jogo fictício "Rápido": início, troca,
│                            #   tempo zerado (timer e lance atrasado), desconexão, revanche, fim
│                            #   pelo host, Jogo da Velha sem relógio
├── match-cpu.test.js        # casos novos: limitMs por nível, opts repassados, cancelamento
├── match-fixtures.js        # "Rápido" com relógio opcional para os testes da base
├── match-ui.test.js         # casos novos: formatClock, texts.outcome
├── catalog-meta.test.js     # xadrez no catálogo (playersLabel, shortDescription ≤ 90, cor, opção)
└── e2e/layout.mjs           # cenários do Xadrez: 320×568, 360×740, 568×320, 740×360, tablet;
                             #   Confirmar, promoção, sem animação com reduce, capturas nos temas

specs/003-jogos-classicos/contracts/turn-rules.md     # documenta rules.clock e ai.limitMs/opts (na implementação)
specs/003-jogos-classicos/contracts/match-protocol.md # documenta `clock` na visão e o lance de reivindicação
specs/001-central-jogos-bingo/contracts/game-plugin.md # Xadrez no E2E de layout
README.md, PENDENCIAS.md                               # jogo novo, P9 concluída, histórico
package.json, package-lock.json, android/app/build.gradle, public/core/api.js  # versão 3.x.0
```

Nada muda em `public/core/hub.js`, `public/core/match/tables.js`, `public/core/match/scoreboard.js`,
nas regras de `bingo.js`, `velha.js` e dos demais jogos, em `server/` e em
`android/app/src/main/java/` (o host Node e o app servem `public/` como está; o catálogo vem de
`index.js`). `LICENSE` não muda (nenhum código de terceiros).

**Structure Decision**: mesmo layout dos jogos atuais (regras no núcleo, cliente em
`public/games/<id>/`), com as regras divididas em três arquivos do núcleo, como nas Damas: o motor é
testável sozinho e reaproveitado pela busca sem importação circular; só `xadrez.js` é registrado no
catálogo. O relógio entra na base (não nas regras) porque precisa do relógio e dos timers do host
(`ctx.now`, `ctx.setTimeout`) e deve ser oferecido aos próximos jogos sem mudar o contrato de regras
puras.

## Fases de implementação (para `/speckit-tasks`)

1. **Fundação — motor (testes primeiro)**: `xadrez-engine.test.js` e `xadrez-perft.test.js` com as
   posições e os valores de referência; `xadrez-engine.js` até todos passarem (inclusive profundidade
   4). Bloqueia todo o resto.
2. **US1 — partida entre pessoas (P1)**: `xadrez.js` (contrato de regras, erros em pt-BR, visão com
   destinos legais e recusados, último lance, xeque, capturadas, SAN, `howTo`, textos acessíveis),
   registro no catálogo; cliente com tabuleiro orientado, destaques, seleção, prévia e Confirmar,
   promoção, lista de lances; `texts.outcome` (reuso da 013 ou criado aqui).
3. **US2 — empates e desistência (P1)**: empates automáticos e reivindicações nas regras, contagens
   50/75 na visão e no cliente; proposta de empate da base da 013 (reuso ou criada aqui, sem mudança) e
   desistência com confirmação (já existe); testes de regressão do Jogo da Velha e do Bingo.
4. **US3 — relógio (P2)**: extensão `rules.clock` em `turn-game.js` com `match-clock.test.js`; opção
   no `meta`; relógios no `match-ui.js` (`formatClock`, destaque dos 30 s, décimos nos 10 s); tempo
   esgotado sem material para mate; desconexão com relógio correndo.
5. **US4 — computador e demonstração (P2)**: `xadrez-ai.js` com busca em partes e prazo; extensão de
   `cpu.js` (limite por nível, opts, cancelamento); `xadrez-ai.test.js`; `xadrez-series.mjs` e
   calibração dos orçamentos (research, Decisões 11 a 13); medição no aparelho de referência.
6. **US5 — conforto (P3)**: limiar de 44 px, paisagem baixa, tokens de tabuleiro com contraste medido
   nos dois temas, animações (008 ou CSS) e "reduzir movimento", leitor de tela.
7. **Polimento e entrega**: cenários no `layout.mjs` e capturas; emulador; revisão independente;
   contratos da 003/001; README e PENDENCIAS (P9); versão 3.x.0; validação do dono em 2 aparelhos
   reais (SC-013) antes de marcar como concluído.

## Complexity Tracking

| Violação | Por que é necessária | Alternativa mais simples rejeitada porque |
| --- | --- | --- |
| Casas do tabuleiro menores que 44 px (princípio II) em celulares em retrato: a 320 px o tabuleiro tem cerca de 312 px (casas de ~39 px); a 360 px, ~352 px (44 px no limite). | O tabuleiro 8×8 precisa aparecer inteiro (003, Edge Cases; FR-032). Mitigação: com casa < 44 px, o lance passa por uma prévia e só é enviado em "Confirmar" (≥ 44 px), com "Cancelar"; só os destinos legais ficam destacados; controles fora do tabuleiro mantêm 44 px; SC-009 mede que nenhum lance sai para casa diferente da confirmada. | Rolagem ou zoom esconde parte do tabuleiro e quebra a leitura da posição; ampliar só a região tocada exige gesto extra a cada lance e é mais difícil de testar; casas de 44 px (352 px) não cabem em 320 px. |
| Busca do computador assíncrona, em partes (não é violação de princípio, mas é complexidade a mais na IA). | O difícil pode pensar até 5 s (003, FR-010c); uma busca síncrona desse tamanho seguraria o laço do host e atrasaria lances das outras mesas (FR-039, SC-006). | Busca síncrona curta (enfraquece o difícil e não garante a ordem dos níveis); Web Worker (o host desktop exigiria `worker_threads`, API exclusiva do Node no núcleo); processar mesas em fila sem fatias (uma mesa ainda travaria as outras por segundos). |
