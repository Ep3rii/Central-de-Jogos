# Implementation Plan: Quatro em Linha

**Branch**: `009-quatro-em-linha` (trabalho direto na `main`, como nas features anteriores) |
**Date**: 2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/009-quatro-em-linha/spec.md`

## Summary

Segundo jogo de turnos da central (etapa 2 da [spec 003](../003-jogos-classicos/spec.md), pendência
P9), construído **só** com o que a base de partidas da 3.1.0 já oferece:

- **Regras** em `public/core/games/quatro.js`, no contrato de
  [turn-rules](../003-jogos-classicos/contracts/turn-rules.md): grade 7×6 com gravidade, jogada =
  coluna, vitória com quatro ou mais em linha (horizontal, vertical, duas diagonais) a partir da
  última peça, empate com 42 peças, todas as peças das linhas formadas pela jogada vencedora
  informadas para destaque. Assentos "Laranja" (começa) e "Amarelo".
- **Computador** em três níveis dentro do mesmo módulo (`rules.ai`): fácil ao acaso com peso para o
  centro e 50% de chance de completar a vitória; médio com regras táticas (vence, bloqueia ameaça
  única, evita entregar a vitória) e busca rasa com margem de sorteio; difícil com negamax alfa-beta
  de profundidade limitada e teto de nós **determinístico**, ordenação pelo centro e tabela de
  transposição. Ordenação dos níveis medida em séries com semente fixa (≥ 70% das decididas).
- **Cliente** em `public/games/quatro/` dentro da interface comum `public/js/match-ui.js`: cada
  coluna é um botão de altura inteira (≥ 44 px de largura, inclusive em 320 px, com a grade
  ocupando a largura toda da tela), peças com marca de forma além da cor, anúncios para leitores de
  tela, só cores do tema e animação de queda que some com "reduzir movimento".
- **Ficha do catálogo**: cor de bloco menta, faixa de jogadores e descrição curta próprias, ícone
  SVG próprio; registrado depois do Jogo da Velha.
- **Único ajuste genérico** na base: texto opcional `texts.win` no `outcomeText` do `match-ui.js`
  (motivo "quatro em linha" no resultado, FR-008), sem efeito no Jogo da Velha.
- **Versão**: 3.x.0 (próxima MINOR livre no release; nunca a 3.3.0 nem a 3.4.0, reservadas para as
  features 007 e 008 — na ordem do `specs/ROADMAP-007-019.md`, 3.5.0; research, Decisão 14), MINOR, sem
  mudar identificadores de rede nem de armazenamento.

## Technical Context

**Language/Version**: JavaScript ES2020 (módulos ES, sem build) no núcleo e no cliente; HTML/CSS e
SVG; Node.js ≥ 20 para testes e host desktop. Nada muda no Java do plugin Android.

**Primary Dependencies**: nenhuma nova. Busca da IA, detecção de linhas e desenho da grade são
código do projeto. Capacitor 9 só no build do APK.

**Storage**: memória do host enquanto a sala existe (estado das mesas e placar em `ctx.session`, como
no Jogo da Velha). Nenhuma chave nova em `localStorage`; a `juntaai.lastGame` da 006 passa a poder
guardar `quatro`.

**Testing**: `node --test` — regras (`tests/quatro.test.js`), computador
(`tests/quatro-ai.test.js`: séries com semente fixa, posições táticas, tempo, variedade), integração
com a base (`tests/quatro-match.test.js`: modos, revanche com troca de quem começa, mesa contra o
computador, placar, informação pública), `match-ui` (`texts.win`) e catálogo (`catalog-meta`). E2E de
layout `tests/e2e/layout.mjs` (Playwright, fora do `npm test`) nos 9 tamanhos já usados; emulador;
2 aparelhos reais (SC-009).

**Target Platform**: app Android 8+ (host e jogador, WebView) e navegadores móveis (jogador); host
desktop Node opcional.

**Project Type**: app móvel híbrido + web com núcleo compartilhado.

**Performance Goals**: jogada visível em < 1 s (SC-001); 8 jogadores em 4 mesas sem atraso
(SC-007); computador responde em ≤ 2 s no aparelho host de referência, contando o atraso natural de
até 900 ms da base (`cpu.js`), o que deixa ≤ 1,1 s para `ai.choose`; metas de projeto para o
difícil: ≤ 300 ms no computador de desenvolvimento e ≤ 500 ms no aparelho de referência. A busca é
síncrona e bloqueia o host enquanto pensa (o `cpu.js` não a interrompe), então essa meta também
protege as jogadas das outras mesas (SC-001/SC-007; research, Decisões 6 e 15).

**Constraints**: offline/LAN; host autoritativo; 320 px sem rolagem horizontal com colunas ≥ 44 px;
paisagem baixa com grade e vez visíveis juntas; sem cores fixas, nem como reserva: apelidos locais
`--q-*` com os papéis da 007 e reserva nos tokens atuais (research, Decisão 9); animações só em
`transform`/`opacity`, ≤ 600 ms e desligadas com "reduzir movimento" (feature 008); `ai.choose`
determinístico dado o `random` (sem relógio).

**Scale/Scope**: 1 módulo de regras (~400 linhas com a IA), 1 cliente de tabuleiro, 1 folha de
estilo, 1 ícone, 4 arquivos de teste novos; nenhuma mudança em hub, protocolo, Bingo ou regras do
Jogo da Velha.

**Dependências entre specs**:

- **Obrigatória (já entregue)**: [003](../003-jogos-classicos/plan.md) (base de partidas, 3.1.0) e
  [006](../006-polimento-central/plan.md) (metadados do catálogo, poses do mascote, 3.2.2).
- **Opcionais, sem bloqueio**: [007](../007-tema-claro-escuro/spec.md) (tema claro/escuro) e
  [008](../008-animacoes/spec.md) (sistema de movimento). Se já estiverem na `main` quando a
  implementação começar, o jogo usa os movimentos nomeados da 008 (`cair`, `destacar`); se não, uma
  animação local mínima, escrita para ser trocada sem mudar a lógica. As cores usam os apelidos
  `--q-*`, que pegam os papéis da 007 quando ela existir e os tokens atuais quando não, **em
  qualquer ordem de entrega** — a 007 só adapta Bingo e Jogo da Velha, então o Quatro em Linha não
  pode depender de ser migrado por ela (research, Decisões 9 e 10).
- **Versão**: a 3.3.0 é da 007 (007 › FR-026); esta feature nunca a usa (research, Decisão 14).

Não há itens "NEEDS CLARIFICATION": todas as decisões estão em [research.md](./research.md).

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.* Constituição JuntaAí v1.2.0.

| Princípio | Situação |
| --- | --- |
| I. Host local autoritativo | ✅ Toda jogada passa por `rules.applyMove` no host; sorteio de cores e IA rodam no host com `ctx.random`; o cliente só mostra a jogada otimista e a desfaz se o host recusar. |
| II. Mobile-first, 320 px, toque ≥ 44 px | ✅ A coluna inteira é o alvo de toque (≥ 44 px de largura); em telas estreitas a grade usa a largura total da tela (7 × 44 = 308 px ≤ 320 px); em paisagem baixa as casas podem ficar mais baixas, mas o alvo continua sendo a coluna (research, Decisão 7). Reconexão de 5 min herdada da base. |
| III. Jogos como plugins | ✅ Regras + cliente próprios (`quatro.js`, `public/games/quatro/`); registro em `index.js`. O único ajuste na base (`texts.win`) é opcional e não muda o Jogo da Velha nem o Bingo (FR-010, SC-008). |
| IV. Sem dependências de runtime | ✅ IA e detecção de linhas próprias; nada no `package.json`. |
| V. Conteúdo neutro e livre | ✅ Nome genérico "Quatro em Linha"; ícone SVG e textos do projeto; regras descritas com palavras próprias. |
| VI. Testes automatizados | ✅ Regras (SC-002, SC-003), IA (SC-004), integração com a base e catálogo cobertos por `node --test` antes da entrega. |
| Identidade (chaves/IDs) | ✅ Nenhum identificador de rede ou armazenamento muda; versão MINOR. |
| Fluxo (spec-kit; "Novos jogos: `specs/NNN-jogo-<nome>/`") | ✅ Ciclo spec-kit completo. A pasta se chama `specs/009-quatro-em-linha/`, sem o prefixo `jogo-`: a numeração e os nomes das pastas 007–019 foram fixados no planejamento do conjunto e já são citados entre as specs; desvio só de nome de pasta, sem efeito em código (mesmo caso da `003-jogos-classicos`). |

Sem violações; "Complexity Tracking" vazio.

*Reavaliação pós-design*: PASS. O design ([data-model.md](./data-model.md),
[contracts/](./contracts/)) mantém o host como única fonte de verdade, não acrescenta dependências e
não muda o contrato de plugins; a miniatura da grade nas listas do host não é tocável e por isso não
precisa de 44 px (research, Decisão 7).

## Project Structure

### Documentation (this feature)

```text
specs/009-quatro-em-linha/
├── spec.md
├── plan.md                  # este arquivo
├── research.md              # Fase 0
├── data-model.md            # Fase 1
├── quickstart.md            # Fase 1
├── contracts/
│   ├── quatro-rules.md      # módulo de regras: estado, jogada, resultado, erros, IA
│   └── quatro-board-ui.md   # cliente do tabuleiro: DOM, toque, acessibilidade, tema, animação
├── checklists/requirements.md
└── tasks.md                 # /speckit-tasks (próximo passo)
```

### Source Code (repository root)

```text
public/core/games/
├── quatro.js                # NOVO — regras + IA (fácil/médio/difícil) + howTo + meta + create
│                            #   (contracts/quatro-rules.md); helpers puros de texto acessível
│                            #   (columnLabel, moveAnnouncement) exportados para teste
└── index.js                 # registra `quatro` depois de `velha` (ordem da grade: bingo, velha, quatro)

public/games/quatro/         # NOVO — cliente (contracts/quatro-board-ui.md)
├── client.js                # createBoard(): 7 colunas-botão × 6 casas, jogada otimista,
│                            #   sugestão da próxima casa, região aria-live, animação de queda
├── style.css                # grade e peças só com tokens do tema; largura total em telas
│                            #   estreitas; faixa de paisagem baixa; animações com reduced-motion
└── icon.svg                 # arte própria do cartão (grade com peças laranja e amarela)

public/js/match-ui.js        # outcomeText aceita `texts.win` opcional (motivo da vitória, FR-008);
                             #   sem `texts.win` o texto é idêntico ao atual (Jogo da Velha)

tests/
├── quatro.test.js           # NOVO — regras: gravidade, recusas, 4 direções, bordas, 5+, linhas
│                            #   duplas, empate, imutabilidade, legalMoves × applyMove, viewFor,
│                            #   howTo, textos acessíveis
├── quatro-ai.test.js        # NOVO — séries com semente fixa (ordenação ≥ 70%), táticas (vencer,
│                            #   bloquear, não entregar), fácil derrotável, tempo, variedade,
│                            #   decide só pela visão
├── quatro-match.test.js     # NOVO — com a base: 3 modos, cores sorteadas, revanche troca quem
│                            #   começa, quem ganha fica, mesa cpu, demo fora do placar, visão
│                            #   pública igual à dos assentos, 8 jogadores em 4 mesas
├── match-ui.test.js         # caso novo: texts.win opcional; texto do Jogo da Velha inalterado
├── catalog-meta.test.js     # caso novo: Quatro em Linha sem "1+" (os genéricos já valem para ele)
└── e2e/layout.mjs           # cenários do Quatro em Linha nos 9 tamanhos (SC-006): grade inteira,
                             #   colunas ≥ 44 px, sem rolagem horizontal, grade e vez juntas em LS

specs/003-jogos-classicos/contracts/match-protocol.md  # exemplo de `move` do Quatro em Linha ({col})
README.md                    # lista de jogos
PENDENCIAS.md                # P9: etapa 2 entregue (no commit da implementação)
package.json, package-lock.json, android/app/build.gradle, public/core/api.js
                             # versão 3.x.0 e versionCode seguinte, no release
```

Nada muda em `public/core/hub.js`, `public/core/match/*`, `public/core/games/velha.js`,
`public/core/games/bingo.js`, `server/` e `android/app/src/main/java/` (o host Node e o app servem
`public/` como está; o catálogo vem de `index.js`).

**Structure Decision**: mesmo layout do Jogo da Velha (princípio III): regras e IA num único módulo
do núcleo, testável em Node sem DOM; o cliente só desenha a grade dentro do `match-ui`; a folha de
estilo do jogo só é carregada com o jogo ativo (`public/js/games.js`), então os ajustes de layout da
mesa ficam nela, sem tocar em `app.css`.

## Fases de implementação (para `/speckit-tasks`)

1. **Fundação (regras, testes primeiro)**: `quatro.test.js` com as posições de SC-002/SC-003;
   `quatro.js` com estado, `applyMove`, detecção de linhas a partir da última peça, `outcome`,
   `legalMoves`, `viewFor`, `howTo`, textos acessíveis e `meta`; registro em `index.js`.
2. **US1 Partida entre pessoas**: `quatro-match.test.js` (modos, revanche, fila, espectadores);
   cliente `createBoard` (colunas, otimista, sugestão, destaque, empate, `aria-live`), `style.css`
   (tokens, 320 px com largura total, LS), `texts` (`draw`, `win`) e o ajuste `texts.win` no
   `match-ui.js` com teste.
3. **US2 Computador**: `quatro-ai.test.js` (táticas, séries, tempo, variedade) e `rules.ai`
   (fácil, médio, difícil); calibrar profundidade e teto de nós até cumprir ordenação e tempo
   (research, Decisão 5); demonstração pela base, sem código novo.
4. **US3 Ficha e "Como jogar"**: `icon.svg`, textos do `meta`, cor menta, caso em
   `catalog-meta.test.js`; conferir `howTo` na tela.
5. **Tema e movimento**: se a 007 estiver na `main`, conferir que os apelidos `--q-*` pegam os
   papéis dela, incluir o jogo no teste de cores fixas e medir contraste nos dois temas; se a 008
   estiver, usar `cair` e `destacar` e respeitar "Reduzir animações"; senão, conferir a animação
   local com `prefers-reduced-motion`.
6. **Polimento e entrega**: cenários no `layout.mjs` e capturas; emulador; revisão independente;
   README, `match-protocol.md`, PENDENCIAS (P9); versão 3.x.0; teste do dono em 2 aparelhos reais
   (SC-009) antes de marcar como concluído.

## Complexity Tracking

Sem violações da constituição.
