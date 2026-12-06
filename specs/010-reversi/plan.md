# Implementation Plan: Reversi

**Branch**: `010-reversi` (trabalho direto na `main`, como nas features anteriores) |
**Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/010-reversi/spec.md`

**Versão alvo**: 3.x.0 (definida no release), com `versionCode` maior que o da versão instalada no
momento da entrega (hoje 3.2.2 / 15) e assinatura com a chave fixa.

**Depende de**: [spec 003](../003-jogos-classicos/spec.md) (base de partidas da 3.1.0, já
implementada — obrigatória). **Não bloqueia em**: [spec 007](../007-tema-claro-escuro/spec.md)
(tema claro/escuro) e [spec 008](../008-animacoes/spec.md) (animações): se chegarem antes, o
Reversi usa os nomes de cor e os movimentos delas; se não, segue as regras da 3.2.2
([research](./research.md), Decisões 9 e 10). Irmã mais próxima: [spec 009](../009-quatro-em-linha/spec.md)
(Quatro em Linha), sem dependência entre as duas.

## Summary

Terceiro jogo de turnos sobre a base de partidas da 3.1.0, **sem mudar a base**: um módulo de
regras `public/core/games/reversi.js` (contrato `turn-rules.md` da 003) com tabuleiro 8×8, viradas
nas 8 direções, **passe automático resolvido dentro de `applyMove`**, fim por bloqueio, contagem
final e computador em três níveis (fácil aleatório/guloso, médio com busca de 2 meios-lances e
tabela posicional, difícil com alfa-beta em aprofundamento iterativo e final exato, todos com
orçamento de nós determinístico). O cliente `public/games/reversi/` desenha só o tabuleiro dentro do
`match-ui.js`: casas válidas e prévia das viradas vêm prontas do host na visão do jogador da vez,
jogada em **dois passos (escolher + "Jogar aqui")** quando a casa medida tem menos de 44 px, destaque
estático da última jogada, aviso de passe, contagem final, nomes acessíveis "d4, branca" e virada
animada só com movimento permitido. Cores só por nomes de cor do tema.

## Technical Context

**Language/Version**: JavaScript ES2020 (módulos ES, sem build) no núcleo e no cliente; HTML/CSS/SVG.
Node.js ≥ 20 para testes e host desktop. Sem mudanças em Java (Android) nem no host Node.

**Primary Dependencies**: nenhuma nova. IA própria (alfa-beta escrito no projeto).

**Storage**: memória do host (estado da partida dentro da Mesa da base). Nada novo em `localStorage`.

**Testing**: `node --test` — regras (`tests/reversi.test.js`), computador (`tests/reversi-ai.test.js`,
com série curta no `npm test` e série completa de 200 partidas por par com
`JUNTAAI_FULL_SERIES=1`), catálogo (`tests/catalog-meta.test.js`, já cobre o novo jogo), cliente sem DOM
(`tests/reversi-client.test.js`), contraste (`tests/reversi-theme.test.js`),
integração com a base (mesa pvp/cpu/demo com o Reversi em `tests/reversi-match.test.js`); E2E de
layout `tests/e2e/layout.mjs` (320×568, paisagem baixa, tablet; dois passos; contraste); emulador e 2
aparelhos reais (SC-012).

**Target Platform**: app Android 8+ (host e jogador, WebView) e navegadores móveis (jogador); host
desktop Node opcional.

**Project Type**: app móvel híbrido (Capacitor) + núcleo web compartilhado.

**Performance Goals**: jogada visível em < 1 s nos outros aparelhos (SC-001, SC-011); computador
responde em ≤ 2 s contando o atraso natural de 400–900 ms (FR-025, SC-004): a escolha do difícil
fica limitada a 40 000 nós (calibrado na implementação; meta ≤ 600 ms no
aparelho host de referência).

**Constraints**: offline/LAN; host autoritativo (casas válidas e viradas calculadas só no host);
≥ 320 px sem rolagem horizontal; controles fora do tabuleiro ≥ 44 px; exceção de 44 px nas casas
com confirmação em dois passos (Complexity Tracking); contraste ≥ 3:1 peça/casa (preenchimento ou
borda, regra da 007) e marca da casa marcada/casa comum nos dois temas; só nomes de cor do
contrato da 007, sem nomes novos; animações só com `prefers-reduced-motion: no-preference` (e sem
"Reduzir animações" da 008, se existir), sequência ≤ 600 ms.

**Scale/Scope**: 1 jogo novo (regras + cliente + arte), até 4 mesas simultâneas com 8 jogadores
(SC-011); nenhuma mudança na base de partidas, na central, no protocolo, no Android ou no host Node.

Não há itens "NEEDS CLARIFICATION": as escolhas técnicas estão em [research.md](./research.md).

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.* Constituição JuntaAí v1.2.0.

| Princípio | Atendimento | Situação |
| --- | --- | --- |
| I. Host local autoritativo | `applyMove` no host valida a casa, calcula as viradas e resolve o passe; casas válidas e prévia de viradas chegam prontas na visão do jogador da vez (o cliente não decide nada); IA roda no host. | ✅ |
| II. Mobile-first, 320 px, toque ≥ 44 px | Tabuleiro inteiro em 320 px e paisagem baixa (garantias da 005). Casas de 8×8 ficam com ~35 px em 320 px: **exceção prevista na 003**, cumprida por escolher + confirmar num botão ≥ 44 px; com casa ≥ 44 px, toque único. Reconexão de 5 min da base. | ✅ (exceção justificada abaixo) |
| III. Jogos como plugins | Só `reversi.js` + `public/games/reversi/` + registro no catálogo; nenhuma linha da base, do Bingo ou do Jogo da Velha muda. Sem a 007, só se adiantam em `app.css` nomes de cor que já são do contrato da 007 (nenhuma lógica de outro jogo). | ✅ |
| IV. Sem dependências de runtime | IA e regras próprias; nada no `package.json` além da versão. | ✅ |
| V. Conteúdo neutro e livre | Nome genérico "Reversi"; textos de "Como jogar" e arte SVG próprios; sem o nome comercial registrado. | ✅ |
| VI. Testes automatizados | Regras (8 direções, várias direções, recusas, passe, dois passes, cheio, zerado, empate, coerência `legalMoves`×`applyMove`) e séries do computador com `node --test`. | ✅ |
| Identidade (chaves/IDs) | Nenhuma chave nova; `applicationId`, NSD e `/api/room` inalterados; id do jogo `reversi`. | ✅ |

**Resultado**: PASS, com uma exceção registrada (alvo de toque das casas) em Complexity Tracking.

*Reavaliação pós-design*: PASS — data-model e contratos mantêm o host como única fonte, não
estendem o contrato da base e não adicionam dependências.

## Project Structure

### Documentation (this feature)

```text
specs/010-reversi/
├── spec.md
├── plan.md                  # este arquivo
├── research.md              # Fase 0
├── data-model.md            # Fase 1
├── quickstart.md            # Fase 1
├── contracts/
│   ├── reversi-rules.md     # módulo de regras: estado, jogada, passe, fim, visão, IA
│   └── reversi-ui.md        # cliente: tabuleiro, dois passos, avisos, acessibilidade, tema, movimento
├── checklists/requirements.md
└── tasks.md                 # /speckit-tasks (próximo passo)
```

### Source Code (repository root)

```text
public/core/games/
├── reversi.js               # NOVO — rules (init, turn, applyMove com passe, outcome, legalMoves,
│                            #   viewFor com moves/flips só para o assento da vez, howTo, ai),
│                            #   meta (playersLabel, shortDescription, color 'cream'), create
└── index.js                 # registra o Reversi depois do Jogo da Velha

public/games/reversi/        # NOVO — cliente
├── board-view.js            # funções puras sem DOM (needsConfirm, rótulos, anúncios, descarte da
│                            #   seleção, decisão de animar), testáveis no Node
├── client.js                # createMatchUI(root, api, { createBoard }) + tabuleiro 8×8, seleção,
│                            #   "Jogar aqui", prévia, destaque, aviso de passe, contagem, aria-live
├── style.css                # só var(--…) do tema; animação de virada sob prefers-reduced-motion
└── icon.svg                 # arte própria do cartão (peças em diagonal num tabuleiro estilizado)

public/css/app.css           # SÓ SE a 007 não tiver chegado: os nomes da 007 usados pelo Reversi
                             #   (--board, --board-cell, --board-line, --piece-dark/-edge,
                             #   --piece-light/-edge, --highlight-text, --accent-text) com os
                             #   valores escuros do contrato da 007 — research, Decisão 9

tests/
├── reversi.test.js          # NOVO — regras (FR-004..FR-012, FR-032; SC-002, SC-003)
├── reversi-ai.test.js       # NOVO — legalidade, determinismo, tempo, posições táticas, séries
│                            #   (curta por padrão; 200 por par com JUNTAAI_FULL_SERIES=1)
├── reversi-match.test.js    # NOVO — Reversi na base: pvp com passe, cpu com passe seguido do
│                            #   computador, demo fora do placar, revanche troca cores, visão
│                            #   pública sem `moves`, carga 8 jogadores/4 mesas (SC-011)
├── reversi-client.test.js   # NOVO — funções puras de board-view.js (dois passos, rótulos, anúncios)
├── reversi-theme.test.js    # NOVO — contraste dos nomes de cor e CSS do jogo sem cor literal
├── catalog-meta.test.js     # sem mudança: já percorre todo o catálogo (inclui o teste de vizinhos)
└── e2e/layout.mjs           # cenários reversi: 320×568, paisagem baixa, tablet, dois passos,
                             #   contraste nos temas disponíveis, reduzir movimento

package.json, package-lock.json, android/app/build.gradle, public/core/api.js   # versão 3.x.0
README.md                    # Reversi na lista de jogos (na entrega)
PENDENCIAS.md                # P9: Reversi entregue (no commit da entrega)
```

Arquivos **não tocados**: `public/core/match/*`, `public/core/hub.js`, `public/js/match-ui.js`,
`public/js/*.js` da central, `public/games/bingo/*`, `public/games/velha/*`, `server/*`,
`android/app/src/main/java/**`, `specs/001-central-jogos-bingo/contracts/game-plugin.md`.

**Structure Decision**: mesmo layout dos jogos atuais (regras em `public/core/games/<id>.js`,
cliente em `public/games/<id>/`). Tudo o que é específico do Reversi (passe, contagem, prévia)
fica no módulo de regras e no cliente, sem extensão da base: a base já reagenda o computador quando
a vez continua com ele (`cpu.schedule` olha `match.turn` depois de cada jogada) e já entrega
`viewFor(state, assentoDoDestinatário)` por destinatário.

## Fases de implementação (para `/speckit-tasks`)

1. **Regras (US1, P1)** — testes primeiro: posição inicial, coordenadas, `legalMoves`, viradas em 8
   direções e várias ao mesmo tempo, recusas com mensagens, passe automático e registro do passe,
   dois passes, tabuleiro cheio, jogador zerado, empate, contagem, coerência `legalMoves`×`applyMove`
   (geração aleatória com semente), imutabilidade do estado. Depois `reversi.js` (sem IA) e registro
   no catálogo.
2. **Computador (US2, P1)** — avaliação posicional + mobilidade; fácil, médio e difícil
   ([contrato](./contracts/reversi-rules.md) › IA); testes de legalidade, `viewFor`, tempo, posições
   táticas (canto disponível, final exato) e séries ordenadas.
3. **Cliente (US1/US3)** — tabuleiro 8×8 no `match-ui`, casas marcadas e prévia a partir de
   `board.moves`, envio otimista com desfazer, destaque da última jogada, aviso de passe, contagem
   final, mascote comemorando (já vem do `match-ui`), vibração na jogada aceita, "Como jogar".
4. **Telas, tema e movimento (US4, P2)** — medição da casa e dois passos (< 44 px), paisagem baixa,
   tabuleiro reduzido nas mesas do host, nomes de cor do tema (ou criação deles, Decisão 9),
   contraste, virada animada com `prefers-reduced-motion` (ou a 008), leitores de tela.
5. **Integração com a base e sessão (US3)** — `reversi-match.test.js` (modos, revanche com cores
   trocadas, fila com empate, demo, reconexão com passe, carga).
6. **Polimento e entrega** — E2E `layout.mjs` com capturas, série completa do computador
   (`JUNTAAI_FULL_SERIES=1`), README, versão 3.x.0 / `versionCode` seguinte, APK no emulador,
   rodada em 2 aparelhos reais com o dono (SC-012), `PENDENCIAS.md`.

## Complexity Tracking

| Violação | Por que é necessária | Alternativa mais simples rejeitada porque |
| --- | --- | --- |
| Casas do tabuleiro < 44 px em celulares (princípio II) | 8 casas + bordas em 320 px dão ~35 px por casa; o tabuleiro precisa aparecer inteiro (003 › Edge Cases; FR-018). | Rolagem ou zoom do tabuleiro esconde parte da posição e quebra a leitura do jogo; casas de 44 px exigiriam 352 px só de tabuleiro. A exceção é limitada: o toque na casa só **seleciona**, e a jogada é enviada por um botão ≥ 44 px (FR-016; [research](./research.md), Decisão 7). |
