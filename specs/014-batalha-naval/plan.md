# Implementation Plan: Batalha Naval

**Branch**: `014-batalha-naval` (trabalho direto na `main`, como nas features anteriores) |
**Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/014-batalha-naval/spec.md`

## Summary

Batalha Naval como jogo de turnos sobre a base de partidas da 003 (3.1.0), o primeiro com
**informação oculta** e com uma fase **simultânea** (posicionamento) antes dos turnos:

- **Regras no núcleo**, em três módulos puros: frota (`naval-fleet.js`: navios, coordenadas,
  validação com a regra de não encostar nas 8 direções, frota aleatória garantida), computador
  (`naval-ai.js`: três níveis que recebem **só a visão** do assento) e o módulo de regras do contrato
  `turn-rules.md` (`naval.js`: `rules`, `meta`, `create`).
- **Duas extensões opcionais e retrocompatíveis da base** (`public/core/match/`), genéricas para
  qualquer jogo com fase simultânea ou segredo (o Dominó, [017](../017-domino/spec.md), tem extensão
  própria e pode adotá-las depois):
  1. `rules.waitingOn(state) → assentos` — de quem a partida espera uma ação. Permite a fase
     simultânea (os dois posicionam ao mesmo tempo, sem "vez"), faz o computador agir no
     posicionamento e delega à regra a recusa de "fora da vez". Sem o gancho, nada muda (Jogo da
     Velha e os outros jogos de turnos).
  2. `rules.viewFor(state, seat, info)` recebe um terceiro argumento `info = { kind, outcome }`, para
     a regra revelar as frotas **só** no fim com resultado e na demonstração (só na tela do host), e
     nunca nas partidas encerradas sem resultado.
- **O posicionamento nunca vai ao host peça por peça**: o rascunho fica no aparelho e só a frota
  completa é enviada ao tocar Pronto (`{type:'ready', fleet}`), então nem o progresso vaza
  (FR-020). "Editar frota" é `{type:'unready'}`.
- **Visão = pública + própria frota**: a visão pública (espectadores, tela do host e adversário) tem
  só o que é público (situação do posicionamento, tiros e resultados codificados em texto compacto,
  navios afundados e restantes por nome, último tiro); a do jogador acrescenta só a própria frota.
  O acerto é anônimo; o nome só aparece no afundamento.
- **Garantia de não vazamento por indistinguibilidade**: os testes jogam a mesma partida com duas
  frotas escondidas diferentes que dão os mesmos resultados de tiro e exigem que **tudo** o que chega
  ao adversário, aos espectadores e à tela do host (visões, eventos, erros, reconexão, revanche) seja
  idêntico byte a byte (SC-003).
- **Computador** em três níveis medidos por **média de tiros** para afundar a frota em séries de 500
  frotas sorteadas (fácil casual, médio caça e persegue, difícil por densidade de probabilidade com
  exclusões pelas regras), mais a regra dos 70% da spec 003 em confrontos diretos.
- **Cliente** `public/games/naval/`: posicionamento por escolher navio → tocar → prévia ajustável →
  Confirmar; batalha por marcar casa → Disparar; uma grade por vez com o seletor "Minha frota /
  Alvo" em telas estreitas e as duas lado a lado em telas largas; cores só do tema, com símbolos
  além da cor; animações curtas só sem "reduzir movimento".
- **Versão**: 3.x.0 (definida no release), com código de versão maior que o da versão instalada
  anterior, assinada com a chave fixa.

**Dependências**: base de partidas da [003](../003-jogos-classicos/plan.md) (pronta na 3.1.0);
metadados opcionais do plugin e `haptic()` da [006](../006-polimento-central/plan.md) (prontos na
3.2.2). **Irmãs que não bloqueiam**: [007-tema-claro-escuro](../007-tema-claro-escuro/spec.md) (a
Batalha Naval usa só variáveis de cor do tema; se a 007 chegar antes, os aliases apontam para os
tokens de tabuleiro e de estado dela, com o mapeamento fixo de research.md › Decisão 18),
[008-animacoes](../008-animacoes/spec.md) (se chegar antes, usa os movimentos nomeados que a 008
reserva para a Batalha Naval: `entrar(pop)` no tiro, `destacar` no afundamento, mais `recusar`,
`selecionar`, `revelar` na revelação do fim e a comemoração da base; nunca `capturar`, que tira o
elemento do DOM; se não, animações CSS curtas sob `prefers-reduced-motion: no-preference`) e
[009-quatro-em-linha](../009-quatro-em-linha/plan.md) (o texto opcional `texts.win` do
`match-ui.js`; se a 009 ainda não tiver entrado, esta etapa o cria exatamente como a 009 o
especifica). Nenhuma outra spec de jogo é pré-requisito. As extensões `waitingOn` e `info` nascem
aqui; o Dominó ([017](../017-domino/plan.md)) planeja a própria extensão multiassento
(`match-multiseat.md`) em `turn-game.js`, sem esses ganchos: as duas são opcionais e independentes,
e quem entrar depois ajusta a sua sobre o código da outra, mantendo os testes de ambas.

## Technical Context

**Language/Version**: JavaScript ES2020 (módulos ES, sem build) no núcleo e no cliente; HTML/CSS/SVG.
Node.js ≥ 20 para testes e host desktop; ≥ 24 só para gerar o APK (Capacitor CLI). Android sem
mudança de código (só versão).

**Primary Dependencies**: nenhuma nova. Capacitor 9.1 só no build.

**Storage**: memória do host (estado da partida dentro da Mesa da base; placar em `ctx.session`).
Rascunho do posicionamento só na memória da página do jogador. Nenhuma chave local nova.

**Testing**: `node --test` — frota (validação nas 8 direções, 10 000 frotas aleatórias), regras
(fases, tiros, erros, afundamento, resultado, coerência `legalMoves`/`applyMove`), informação oculta
por indistinguibilidade (regras e central real com todos os canais), extensões da base com um jogo
fictício simultâneo e o Jogo da Velha sem mudança, computador (legalidade, tempo, cegueira à frota
adversária, ordenação por média de tiros e confrontos diretos), rascunho do posicionamento (funções
puras do cliente), metadados do catálogo, CSS do jogo sem cores fixas, carga com 4 mesas; E2E de
layout `tests/e2e/layout.mjs` (Playwright, fora do `npm test`); emulador; 2 aparelhos reais (SC-010).

**Target Platform**: app Android 8+ (host e jogador, WebView) e navegadores móveis (jogador); host
desktop Node opcional.

**Project Type**: app móvel híbrido (Capacitor) + núcleo web compartilhado.

**Performance Goals**: tiro visível nos outros aparelhos em < 1 s (SC-001); computador responde em
≤ 2 s contando o atraso natural de 400–900 ms da base (SC-006), com `ai.choose` ≤ 20 ms por tiro no
Node dos testes; frota aleatória em < 5 ms (meta), < 0,5 s no pior caso no aparelho (SC-004); visão
pública de uma mesa ≤ 1 KB em JSON; 8 jogadores em 4 mesas com cada tiro difundido a todos em
< 1 s (teste de carga da base).

**Constraints**: offline/LAN; host autoritativo; informação oculta filtrada no host (nada secreto
nos dados de quem não é o dono); 320 px a tablet e paisagem baixa (faixa da 005); controles fora da
grade ≥ 44 px; casas < 44 px só com selecionar e confirmar (exceção justificada em Complexity
Tracking); símbolo além da cor; contraste ≥ 3:1 dos estados contra o mar e ≥ 4,5:1 nos textos, nos
dois temas; nenhuma cor fixa no CSS do jogo; sem `:has()` no layout essencial; animações só em
`transform`/`opacity`.

**Scale/Scope**: 1 jogo novo (3 módulos de núcleo + cliente com 2 módulos), 2 extensões opcionais da
base (`waitingOn`, `info` do `viewFor`), 1 campo novo opcional na visão da mesa (`waiting`) e o texto
`texts.win` no `match-ui.js` (da 009); até dezenas de jogadores em várias mesas.

Não há itens "NEEDS CLARIFICATION": as decisões técnicas estão em [research.md](./research.md).

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.* Constituição JuntaAí v1.2.0.

| Princípio | Atendimento | Situação |
| --- | --- | --- |
| I. Host local autoritativo | O host guarda as duas frotas, valida a frota inteira no Pronto (o "Aleatório" e o rascunho no aparelho são só conveniência) e cada tiro (vez, casa repetida, grade, fase); resultado de cada tiro, afundamento e vitória decididos só no host. O host filtra o que cada aparelho recebe: nada secreto sai para quem não é o dono (FR-019, FR-020), nem para a tela de jogador do próprio host (P7), que recebe a visão filtrada pelo mesmo caminho dos outros jogadores. | ✅ |
| II. Mobile-first, zero instalação | Grade 10×10 inteira de 320 px a tablet e em paisagem baixa; seletor "Minha frota / Alvo" em telas estreitas; controles fora da grade ≥ 44 px; casas < 44 px com prévia ajustável e Confirmar/Disparar (exceção prevista na 003 e justificada abaixo); reconexão de 5 min da base preserva frota confirmada, tiros e vez. | ✅ (exceção justificada) |
| III. Jogos como plugins | Batalha Naval = regras em `public/core/games/naval*.js` + cliente em `public/games/naval/`; registro em `index.js`. As extensões da base (`waitingOn`, `info`, `waiting` na visão) e `texts.win` são **opcionais**: Bingo, Jogo da Velha e os jogos já planejados não mudam (testes de regressão). | ✅ |
| IV. Sem dependências de runtime | Geração de frotas, validação e computador próprios; nada novo no `package.json`. | ✅ |
| V. Conteúdo neutro e livre | Nome genérico "Batalha Naval"; navios com nomes genéricos de tipo; mar, navios, marcas de tiro e ícone desenhados em CSS/SVG no projeto; "Como jogar" escrito pelo projeto. | ✅ |
| VI. Testes automatizados | Regras, informação oculta (0 vazamentos), extensões da base, rascunho do cliente e computador cobertos por `node --test` antes da entrega (SC-002, SC-003, SC-004, SC-006, SC-008). | ✅ |
| Identidade (chaves/IDs) | Nenhuma chave local nova; `applicationId`, NSD e `/api/room` inalterados; id do jogo `naval`. | ✅ |

**Resultado**: PASS, com a exceção de toque registrada em Complexity Tracking.

*Reavaliação pós-design*: PASS — [data-model.md](./data-model.md) e [contracts/](./contracts/)
mantêm o host como única fonte das frotas e do resultado, definem a filtragem por destinatário com
teste de indistinguibilidade, não acrescentam dependências e só estendem a base com membros
opcionais retrocompatíveis.

## Project Structure

### Documentation (this feature)

```text
specs/014-batalha-naval/
├── spec.md
├── plan.md                  # este arquivo
├── research.md              # Fase 0
├── data-model.md            # Fase 1
├── quickstart.md            # Fase 1
├── contracts/
│   ├── naval-rules.md       # módulo de regras: frota, jogadas, erros, resultado, visões, computador, meta
│   ├── match-extensions.md  # extensões opcionais da base: waitingOn, info do viewFor, waiting na
│   │                        #   visão, computador em fase simultânea; garantia de não vazamento
│   └── naval-ui.md          # cliente: posicionamento, batalha, troca de grades, símbolos, tema,
│                            #   movimento, leitor de tela, avisos
├── checklists/requirements.md
└── tasks.md                 # /speckit-tasks (próximo passo)
```

### Source Code (repository root)

```text
public/core/
├── games/
│   ├── naval-fleet.js      # NOVO — SHIPS (id, nome, tamanho), coordenadas (cell 0..99 ↔ "C5"),
│   │                       #   shipCells, validateFleet (erros em pt-BR), canPlace, randomFleet
│   │                       #   (sorteio com garantia de término), DEFAULT_FLEET; usado pelo host
│   │                       #   e importado pelo cliente (/core/games/naval-fleet.js)
│   ├── naval-ai.js         # NOVO — chooseShot(view, seat, level, random): fácil, médio, difícil
│   │                       #   (densidade de probabilidade com exclusões); só recebe a visão
│   ├── naval.js            # NOVO — rules (init, waitingOn, turn, applyMove, outcome, legalMoves,
│   │                       #   viewFor com info, howTo, ai), meta (textos, cor), create
│   └── index.js            # registra naval no catálogo
└── match/
    ├── turn-game.js        # OPCIONAL rules.waitingOn: playMove delega a recusa de vez à regra;
    │                       #   match.waiting; buildTableView passa info {kind, outcome} ao viewFor
    │                       #   e expõe `waiting` na visão da mesa (só se a regra tiver o gancho)
    └── cpu.js              # assento do computador a agir = primeiro assento de computador em
                            #   match.waiting (com o gancho) ou match.turn (sem ele, como hoje)

public/js/
└── match-ui.js             # texts.win opcional no outcomeText (da 009; criado aqui se faltar)

public/games/naval/         # NOVO — cliente
├── client.js               # createMatchUI + createBoard: posicionamento, batalha, seletor Minha
│                           #   frota/Alvo, duas grades em tela larga, visão de espectador/host,
│                           #   revelação, estatísticas no resultado, avisos (aria-live), haptic,
│                           #   animação só das casas novas (008 ou CSS)
├── placement.js            # NOVO — funções puras do rascunho (escolher, prévia, girar, deslocar,
│                           #   confirmar com motivo, mover, retirar, limpar, aleatório, faltam N)
├── style.css               # só variáveis do tema; grade fluida; paisagem baixa; reduced-motion
└── icon.svg                # arte própria (cartão da central)

android/app/build.gradle, package.json, package-lock.json, public/core/api.js  # versão 3.x.0

tests/
├── naval-fleet.test.js     # NOVO — validação (8 direções, borda, sobreposição, tamanhos, formato),
│                           #   10 000 frotas aleatórias válidas e rápidas, coordenadas
├── naval.test.js           # NOVO — fases, ready/unready, início da batalha, tiros, erros, acerto
│                           #   anônimo, afundamento, vitória, legalMoves × applyMove, howTo
├── naval-hidden.test.js    # NOVO — indistinguibilidade (regras e Hub real): estado, eventos, erros,
│                           #   reconexão, revanche, desistência, abandono, encerramento; revelação
│                           #   no fim; demonstração só no host
├── naval-ai.test.js        # NOVO — legalidade, tempo, cegueira à frota adversária, médias de tiros
│                           #   (500 frotas por nível), confrontos diretos ≥ 70%
├── naval-placement.test.js # NOVO — rascunho do cliente (prévia, motivos, faltam N, aleatório) e
│                           #   style.css sem cores fixas
├── match-waiting.test.js   # NOVO — extensões da base com o jogo fictício "Simultâneo"; Jogo da
│                           #   Velha idêntico sem o gancho; computador agindo na fase simultânea
├── match-load.test.js      # caso novo: 4 mesas de Batalha Naval, visão ≤ 1 KB, difusão < 1 s
├── match-ui.test.js        # texts.win (se a 009 ainda não o trouxe)
├── catalog-meta.test.js    # naval no catálogo: playersLabel, shortDescription ≤ 90, cor
└── e2e/layout.mjs          # posicionamento e batalha em 320×568, 360×740, paisagem baixa e
                            #   tablet; alvos ≥ 44 px; sem rolagem horizontal; reduced-motion;
                            #   capturas nos dois temas (se 007 existir)

specs/003-jogos-classicos/contracts/turn-rules.md      # documenta waitingOn e info (na implementação)
specs/003-jogos-classicos/contracts/match-protocol.md  # documenta `waiting` na visão (na implementação)
specs/001-central-jogos-bingo/contracts/game-plugin.md # lista a Batalha Naval no E2E (na implementação)
README.md, PENDENCIAS.md                               # jogo novo, versão, histórico (na implementação)
```

`server/` não muda (catálogo e base vêm de `public/core/`; o servidor só entrega arquivos e difunde
as visões que a base monta por destinatário); `android/` só muda na versão.
`LocalServerPlugin.java` não muda: ele já envia a cada fluxo a visão própria daquele destinatário.

**Structure Decision**: mesmo layout dos jogos atuais (regras no núcleo, cliente em
`public/games/<id>/`). As regras foram divididas em três arquivos do núcleo para que a validação e o
sorteio da frota sejam os mesmos no host e no aparelho (o cliente importa `naval-fleet.js` para
mostrar o motivo na hora, sem esperar o host) e para que o computador receba só a visão
(`naval-ai.js` não importa nada que leia o estado bruto). As duas extensões ficam na base, e não no
jogo, porque a fase simultânea e a revelação dependem de quem decide a vez e de como a partida
terminou, que são da base; ficam genéricas para outros jogos (o Dominó, 017, planeja extensão
própria e pode adotá-las depois).

## Fases de implementação (para `/speckit-tasks`)

1. **Fundação (frota e base)**: testes primeiro. `naval-fleet.js` (navios, coordenadas, validação
   nas 8 direções, `randomFleet` com garantia de término, `DEFAULT_FLEET`); extensões opcionais da
   base (`waitingOn` em `playMove`/`syncMatch`/`cpu.js`, `info` no `viewFor`, `waiting` na visão)
   com o jogo fictício "Simultâneo" e regressão do Jogo da Velha. Bloqueia todo o resto.
2. **US1 — esconder a frota (P1)**: `naval.js` na fase de posicionamento (`ready`/`unready`, início
   da batalha, visão pública "posicionando/pronto"); registro no catálogo com metadados; cliente com
   `placement.js` (prévia, girar, deslocar, Confirmar com motivo, mover, retirar, Limpar, Aleatório,
   "Faltam N navios", Pronto/Editar frota).
3. **US2 — batalha (P1)**: tiros, erros, acerto anônimo, afundamento com nome, vitória "Afundou toda
   a frota", revelação no fim, estatísticas no resultado, revanche com posicionamento novo e quem
   começa invertido, desistência em qualquer fase; `texts.win`; testes de indistinguibilidade em
   todos os canais (SC-003) — entram aqui, não no fim.
4. **US3 — computador e demonstração (P2)**: `naval-ai.js` nos três níveis, frota do computador no
   posicionamento via `waitingOn`, séries automáticas (médias de tiros e confrontos diretos), tempo,
   demonstração com as duas frotas só no host.
5. **US4 — espectadores e tela do host (P2)**: cartão de mesa com as duas grades públicas, navios
   restantes por nome, de quem é a vez, revelação no fim; três modos e placar (sem mudanças na base
   além das extensões); teste de carga com 4 mesas.
6. **US5 — conforto (P2)**: grade fluida em 320 px, seletor Minha frota/Alvo com troca automática,
   duas grades lado a lado em tela larga, paisagem baixa, símbolos e cores do tema com contraste
   medido, animações (008 ou CSS) sem repetição na reconexão, vibração, leitor de tela.
7. **Polimento**: E2E de layout e capturas; emulador; revisão independente; documentação dos
   contratos da 003/001; README e PENDENCIAS; versão 3.x.0; validação em 2 aparelhos reais (SC-010).

## Complexity Tracking

| Violação | Por que é necessária | Alternativa mais simples rejeitada porque |
| --- | --- | --- |
| Casas da grade menores que 44 px (princípio II): a 320 px a grade com coordenadas tem cerca de 296 px, ou seja, casas de ~26 px; em paisagem baixa, ~20 px. | A grade 10×10 precisa aparecer inteira (spec 003, caso-limite "Celular de 320 px"; FR-026). Mitigação: nenhum toque numa casa tem efeito imediato. No posicionamento, o toque só mostra uma prévia, ajustada por Girar e pelas setas (≥ 44 px) e enviada por Confirmar; na batalha, o toque só marca a casa e o tiro sai em Disparar (≥ 44 px), com a coordenada escrita no botão ("Disparar em C5"). Controles fora da grade mantêm 44 px; SC-005 mede que nenhum navio para fora da casa pretendida. | Rolagem ou zoom da grade escondem parte do mar e quebram a leitura dos tiros; zoom da região tocada exige gesto extra a cada tiro; casas de 44 px (≥ 460 px de grade) não cabem em 320 px nem em paisagem baixa. |
| Duas extensões na base de partidas (`waitingOn` e `info` do `viewFor`) além do contrato `turn-rules.md` da 003. | A base supõe sempre um único assento da vez e não informa à regra como a partida terminou; sem isso não há posicionamento simultâneo, nem computador posicionando, nem revelação só no fim com resultado (FR-009, FR-010, FR-018, FR-021, FR-025). Ambas são opcionais: sem o gancho, o comportamento é o atual, provado por regressão do Jogo da Velha. | Alternar o posicionamento por turnos (um posiciona, depois o outro) dobra a espera e contraria a spec (FR-003); posicionar fora da partida (antes de `createMatch`) duplicaria na base a reconexão, a desistência e o abandono dessa fase; guardar "como terminou" dentro do estado da regra exigiria que a base mudasse o estado da regra ao desistir ou abandonar, quebrando o princípio de que só `applyMove` muda o estado. |
