# Implementation Plan: Damas

**Branch**: `013-damas` (trabalho direto na `main`, como nas features anteriores) | **Date**: 2026-12-06 |
**Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/013-damas/spec.md`

## Summary

Damas como o próximo jogo de turnos sobre a base de partidas da 003 (3.1.0), sem mudar o
comportamento dos outros jogos:

- **Regras no núcleo**, em três módulos puros: motor (`damas-engine.js`: tabuleiro, geração de
  lances com captura múltipla, dama voadora, lei da quantidade, promoção ao fim do lance, contagens
  de empate), computador (`damas-ai.js`: busca alfa-beta com orçamento de nós) e o módulo de regras
  do contrato `turn-rules.md` (`damas.js`: `rules`, `meta`, `create`). Variante **oficial** (padrão)
  ou **caseira**, escolhida pelo host ao iniciar (`meta.options`).
- **Lance identificado pela casa de origem e pelas casas de pouso em ordem** (`{from, path}`); o host
  valida tudo e devolve, na visão de quem está na vez, a lista dos lances legais, para o cliente só
  destacar e montar a seleção (o cliente não reimplementa regra).
- **Empates automáticos** (repetição tripla, 20 lances só de damas, final de até 2 damas contra 1)
  dentro das regras, com contadores visíveis; **proposta de empate** como extensão **opcional** da
  base (`rules.drawOffer: true`), que o Xadrez poderá reaproveitar.
- **Cliente** `public/games/damas/`: tabuleiro 8×8 orientado pelo assento, selecionar → destinos →
  pousos em ordem → **prévia com "Confirmar"** quando a casa mede menos de 44 px; cores só do tema;
  animações curtas que seguem a 008 (ou a regra atual) e não rodam com "reduzir movimento".
- **Computador** em três níveis, determinístico (orçamento de nós, não de relógio), com séries
  automáticas que medem a ordem dos níveis nas duas variantes.
- **Versão**: 3.x.0 (definida no release), com código de versão maior que o da versão instalada
  anterior, assinada com a chave fixa.

**Dependências**: base de partidas da [003](../003-jogos-classicos/plan.md) (pronta); metadados
opcionais do plugin da [006](../006-polimento-central/plan.md) (prontos). **Irmãs que não bloqueiam**:
[007-tema-claro-escuro](../007-tema-claro-escuro/spec.md) (as Damas usam só cores do tema; se a 007
chegar antes, o mapeamento aponta para os tokens dela) e [008-animacoes](../008-animacoes/spec.md)
(se chegar antes, as Damas usam os movimentos nomeados "deslocar peça", "capturar" e "destacar"; se
não, transições CSS curtas sob `prefers-reduced-motion: no-preference`). Nenhuma outra spec de jogo
(009–012) é pré-requisito; a proposta de empate nasce aqui.

## Technical Context

**Language/Version**: JavaScript ES2020 (módulos ES, sem build) no núcleo e no cliente; HTML/CSS/SVG.
Node.js ≥ 20 para testes e host desktop; ≥ 24 só para gerar o APK (Capacitor CLI). Android sem
mudança de código (só versão).

**Primary Dependencies**: nenhuma nova. Capacitor 9.1 só no build.

**Storage**: memória do host (estado da partida dentro da Mesa da base; placar em `ctx.session`).
Nenhuma chave local nova.

**Testing**: `node --test` — regras com posições preparadas nas duas variantes, empates, proposta de
empate na base (com o jogo fictício "Rápido" e o Jogo da Velha sem mudança), seleção do cliente
(funções puras), metadados do catálogo, ausência de cores fixas no CSS do jogo, séries do computador;
E2E de layout `tests/e2e/layout.mjs` (Playwright, fora do `npm test`); emulador; 2 aparelhos reais.

**Target Platform**: app Android 8+ (host e jogador, WebView) e navegadores móveis (jogador); host
desktop Node opcional.

**Project Type**: app móvel híbrido (Capacitor) + núcleo web compartilhado.

**Performance Goals**: lance visível nos outros aparelhos em < 1 s (SC-002); computador responde em
≤ 2 s no aparelho host de referência contando o atraso natural de 400–900 ms da base (SC-003), o que
deixa à busca ≤ 1 s nele — meta de ≤ 250 ms por lance no Node dos testes; geração de lances de uma
posição em < 1 ms; visão de uma mesa < 4 KB.

**Constraints**: offline/LAN; host autoritativo; 320 px a tablet e paisagem baixa (faixa da 005);
controles fora do tabuleiro ≥ 44 px; casas < 44 px só com selecionar e confirmar (exceção justificada
em Complexity Tracking); contraste ≥ 3:1 entre peças e casas e ≥ 4,5:1 nos textos, nos dois temas;
nenhuma cor fixa no CSS do jogo; sem `:has()` no layout essencial; busca do computador síncrona e
limitada para não segurar o laço do host.

**Scale/Scope**: 1 jogo novo (3 módulos de núcleo + cliente), 1 extensão opcional da base (proposta
de empate) e 1 gancho opcional de texto no `match-ui.js`; até dezenas de jogadores em várias mesas.

Não há itens "NEEDS CLARIFICATION": as decisões técnicas estão em [research.md](./research.md).

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.* Constituição JuntaAí v1.2.0.

| Princípio | Atendimento | Situação |
| --- | --- | --- |
| I. Host local autoritativo | Todo lance é validado no host por `rules.applyMove` (vez, legalidade, captura obrigatória, lei da quantidade); empates automáticos e resultado decididos no host; a lista de lances legais vai pronta na visão; seleção e prévia ficam só no cliente e nada vale antes do envio. | ✅ |
| II. Mobile-first, zero instalação | Tabuleiro inteiro de 320 px a tablet e em paisagem baixa; controles fora dele ≥ 44 px; casas < 44 px com prévia e "Confirmar" (exceção prevista na 003 e justificada abaixo); reconexão de 5 min da base preserva a partida e o pedido de empate. | ✅ (exceção justificada) |
| III. Jogos como plugins | Damas = regras em `public/core/games/damas*.js` + cliente em `public/games/damas/`; registro em `index.js`. A proposta de empate e o gancho de texto do resultado são **opcionais** na base; Bingo e Jogo da Velha não mudam (testes de regressão). | ✅ |
| IV. Sem dependências de runtime | Motor e busca próprios; nada novo no `package.json`. | ✅ |
| V. Conteúdo neutro e livre | Nome genérico "Damas"; tabuleiro, peças, coroa e ícone desenhados em CSS/SVG no projeto; "Como jogar" escrito pelo projeto, sem copiar regulamento. | ✅ |
| VI. Testes automatizados | Regras, empates, proposta de empate, seleção e computador cobertos por `node --test` antes da entrega (SC-001, SC-003, SC-004, SC-009). | ✅ |
| Identidade (chaves/IDs) | Nenhuma chave local nova; `applicationId`, NSD e `/api/room` inalterados; id do jogo `damas`. | ✅ |

**Resultado**: PASS, com a exceção de toque registrada em Complexity Tracking.

*Reavaliação pós-design*: PASS — [data-model.md](./data-model.md) e [contracts/](./contracts/) mantêm
o host como única fonte do estado, não acrescentam dependências e só estendem a base com membros
opcionais retrocompatíveis.

## Project Structure

### Documentation (this feature)

```text
specs/013-damas/
├── spec.md
├── plan.md              # este arquivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/
│   ├── damas-rules.md   # módulo de regras: lance, erros, resultado, visão, opções, computador
│   ├── draw-offer.md    # extensão opcional da base: proposta de empate (ações, visão, eventos)
│   └── damas-ui.md      # cliente: orientação, seleção e confirmação, destaques, tema, movimento, a11y
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (próximo passo)
```

### Source Code (repository root)

```text
public/core/
├── games/
│   ├── damas-engine.js     # NOVO — tabuleiro (string de 64), coordenadas, geração de lances
│   │                       #   (pedra, dama voadora/de uma casa, captura múltipla, peça pulada uma
│   │                       #   vez, lei da quantidade), aplicar lance, promoção, chave de posição,
│   │                       #   contadores de empate, positionFrom() para testes
│   ├── damas-ai.js         # NOVO — avaliação + negamax alfa-beta com aprofundamento iterativo,
│   │                       #   orçamento de nós por nível, sorteio entre lances equivalentes
│   ├── damas.js            # NOVO — rules (contrato turn-rules.md), meta (opção variant, textos,
│   │                       #   cor), howTo por variante, create = createTurnBasedGame(rules, meta)
│   └── index.js            # registra damas no catálogo
└── match/
    └── turn-game.js        # proposta de empate OPCIONAL (rules.drawOffer): ações offerDraw/
                            #   answerDraw, campos drawOffer/drawBlocked na visão da mesa, evento
                            #   drawOffer, recusa implícita no lance do adversário, limpeza no fim

public/js/
└── match-ui.js             # botão "Propor empate" e aviso aceitar/recusar (só se a visão trouxer
                            #   drawOffer); gancho opcional texts.outcome(table, mySeat) para o texto
                            #   do resultado com motivo; botões ≥ 44 px

public/css/app.css          # estilos do pedido de empate no cartão da mesa (tokens do tema)

public/games/damas/         # NOVO — cliente
├── client.js               # createMatchUI + createBoard: 8×8 orientado pelo assento, destaques,
│                           #   prévia e Confirmar/Cancelar, contador de empate, variante, anúncio
│                           #   do último lance, animação do lance novo (008 ou CSS)
├── selection.js            # NOVO — funções puras da seleção (peças jogáveis, próximos pousos,
│                           #   lance completo e sem ambiguidade) e needsConfirm(cellPx)
├── style.css               # só variáveis do tema; faixa de paisagem baixa; reduced-motion
└── icon.svg                # arte própria (cartão da central)

android/app/build.gradle, package.json, package-lock.json, public/core/api.js  # versão 3.x.0

tests/
├── damas.test.js           # NOVO — regras nas duas variantes (posições preparadas, SC-001)
├── damas-draws.test.js     # NOVO — repetição, 20 lances de damas, final de damas, contadores
├── damas-ai.test.js        # NOVO — legalidade, tempo, ordem dos níveis nas duas variantes, término
├── damas-selection.test.js # NOVO — seleção do cliente e limiar de 44 px
├── match-draw-offer.test.js# NOVO — proposta de empate na base (Rápido com drawOffer; Velha sem)
├── catalog-meta.test.js    # damas no catálogo: playersLabel, shortDescription ≤ 90, cor, opções
└── e2e/layout.mjs          # garantias do jogo novo: 320×568, 360×740, paisagem baixa, alvos,
                            #   Confirmar, reduced-motion, capturas nos dois temas (se 007 existir)

specs/003-jogos-classicos/contracts/match-protocol.md  # documenta offerDraw/answerDraw (na implementação)
specs/003-jogos-classicos/contracts/turn-rules.md      # documenta rules.drawOffer (na implementação)
specs/001-central-jogos-bingo/contracts/game-plugin.md # lista Damas no E2E de layout (na implementação)
README.md, PENDENCIAS.md                               # jogo novo, versão, histórico (na implementação)
```

`server/` não muda (o catálogo e a base vêm de `public/core/`); `android/` só muda na versão.

**Structure Decision**: mesmo layout dos jogos atuais (regras no núcleo, cliente em
`public/games/<id>/`). As regras foram divididas em três arquivos do núcleo para o motor ser testável
e reaproveitado pela busca sem importação circular; só `damas.js` é registrado no catálogo. A
proposta de empate entra na base (não nas regras) porque precisa de ações fora da vez e é útil ao
Xadrez (019).

## Fases de implementação (para `/speckit-tasks`)

1. **Fundação (motor)**: testes primeiro com posições preparadas (`positionFrom`); `damas-engine.js`
   com geração de lances das duas variantes, captura múltipla, peça pulada uma vez, lei da quantidade,
   promoção ao fim do lance, chave de posição e contadores. Bloqueia todo o resto.
2. **US1 — partida oficial (P1)**: `damas.js` (contrato de regras, erros em pt-BR, resultado com
   causa, visão com lances legais e último lance, `howTo`), registro no catálogo com metadados e
   opção de variante; cliente com tabuleiro orientado, destaques, seleção por pousos e envio; gancho
   `texts.outcome` no `match-ui.js`.
3. **US2 — variante caseira (P2)**: dama de uma casa, escolha livre da captura, "Como jogar" com as
   diferenças, variante visível para todos.
4. **US3 — computador e demonstração (P2)**: `damas-ai.js`, séries automáticas e calibração dos
   orçamentos nas duas variantes; tempo por lance.
5. **US4 — empates e desistência (P2)**: repetição, 20 lances de damas e final de damas nas regras,
   contadores na visão e no cliente; proposta de empate opcional na base e no `match-ui.js`, com
   testes de regressão do Jogo da Velha e do Bingo.
6. **US5 — conforto (P3)**: limiar de 44 px com prévia e Confirmar/Cancelar, paisagem baixa, cores
   só do tema com contraste medido, animações (008 ou CSS), leitor de tela.
7. **Polimento**: E2E de layout e capturas; emulador; revisão independente; documentação dos
   contratos da 003/001; README e PENDENCIAS; versão 3.x.0; validação em 2 aparelhos reais (SC-010).

## Complexity Tracking

| Violação | Por que é necessária | Alternativa mais simples rejeitada porque |
| --- | --- | --- |
| Casas do tabuleiro menores que 44 px (princípio II) em celulares em retrato: a 320 px o tabuleiro tem cerca de 288 px, ou seja, casas de ~36 px. | O tabuleiro 8×8 precisa aparecer inteiro (spec 003, Edge Cases; FR-024). Mitigação: com casa < 44 px, o lance passa por uma prévia e só é enviado em "Confirmar" (≥ 44 px), com "Cancelar"; destaques mostram só os destinos legais; controles fora do tabuleiro mantêm 44 px; SC-006 mede que nenhum lance sai para casa diferente da confirmada. | Ampliar o tabuleiro com rolagem esconde parte do jogo e quebra a leitura da posição; zoom só da região tocada exige gesto extra a cada lance e é mais difícil de testar; tabuleiro com casas de 44 px (352 px) não cabe em 320 px. |
