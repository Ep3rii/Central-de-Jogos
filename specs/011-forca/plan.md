# Implementation Plan: Jogo da Forca

**Branch**: `011-forca` (trabalho direto na `main`, como nas features anteriores) | **Date**:
2026-12-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/011-forca/spec.md`

**Versão alvo**: 3.x.0 (definida no release: a MINOR seguinte à última publicada; a 3.3.0 e a 3.4.0 estão
reservadas para as features 007 e 008; ordem e números previstos em `specs/ROADMAP-007-019.md`), com `versionCode` maior que o da versão instalada. Quarta etapa de jogo da
[feature 003](../003-jogos-classicos/spec.md) (Assumptions › "Ordem de entrega").

**Depende de** (já entregues): [001](../001-central-jogos-bingo/) (contrato de plugin e protocolo),
[003](../003-jogos-classicos/) (ganchos opcionais `onPlayerStatus`, `ctx.now`, `ctx.session`),
[004](../004-identidade-juntaai/) (paleta e mascote), [005](../005-navegacao-etapas/) (garantias de
layout) e [006](../006-polimento-central/) (metadados do cartão, `mascot(cls, pose)`, `haptic()`).

**Pode chegar antes ou depois, sem bloquear**: [007](../007-tema-claro-escuro/) (tema claro/escuro)
e [008](../008-animacoes/) (sistema de animações). A Forca usa só tokens de cor do tema e animações
condicionadas a "reduzir movimento" (research, Decisões 9 e 10).

## Summary

A Forca é um **jogo da sala toda**, como o Bingo: um único plugin com uma rodada por vez para todos
os jogadores, **sem** a base de mesas de duas pessoas (`public/core/match/`) e **sem** computador
(spec 003, FR-014). O plugin segue o modelo do Bingo (`create(ctx, options)` próprio) e reaproveita
da feature 003 só os ganchos opcionais que já existem na central: `onPlayerStatus` (pular a vez de
quem caiu), `ctx.now` (bloqueio de 3 s com relógio simulado nos testes) e `ctx.session` (placar da
sessão e histórico de palavras sobrevivem a encerrar e iniciar a Forca de novo). **Nada muda na
central, no protocolo, no host Node nem no Android.**

O código fica em três módulos do núcleo: regras puras (`forca-regras.js`: normalização, validação,
revelar letra, chute, vez, pontos, sorteio sem repetir), banco de palavras próprio
(`forca-palavras.js`, 6 categorias × 30+ palavras) e o plugin (`forca.js`: fases, ações, visão por
destinatário com a palavra secreta só no host e no aparelho de quem a escolheu). O cliente
(`public/games/forca/`) desenha palavra, forca em SVG próprio, teclado A–Z, painel de opções do host
e "telão", usando só tokens de cor do tema.

## Technical Context

**Language/Version**: JavaScript ES2020 (módulos ES, sem build) no núcleo e no cliente; HTML/CSS/SVG.
Node.js ≥ 20 para testes e host desktop; ≥ 24 só para gerar o APK.

**Primary Dependencies**: nenhuma nova. Normalização de acentos com `String.prototype.normalize('NFD')`
(disponível no Node e nas WebViews do Android 8+).

**Storage**: memória do host. Estado da rodada na instância do jogo; placar da sessão, histórico de
palavras sorteadas e rodízio de quem escolhe em `ctx.session` (vivem enquanto a sala existir). Nenhuma
chave nova de `localStorage`.

**Testing**: `node --test` — regras puras (acentos, Ç, separadores, letra repetida, 6 erros, chutes,
vez, bloqueio, pontos, empate, rodízio, validação), plugin com a central real (`Hub`) e relógio
simulado, sigilo da palavra (SC-003), banco de palavras (SC-005), sorteio sem repetir (SC-006), carga
com 12 jogadores (SC-001), modelo de tela sem DOM, metadados do catálogo; E2E de layout
(`tests/e2e/layout.mjs`, fora do `npm test`) em 320×568, 360×640 e 640×360; 2 aparelhos reais (SC-009).

**Target Platform**: app Android 8+ (host e jogador, WebView) e navegadores móveis (jogador); host
desktop Node opcional.

**Project Type**: app móvel híbrido + web com núcleo compartilhado (plugin de jogo novo).

**Performance Goals**: palpite visível em todos os aparelhos e no host em < 1 s com 12 jogadores
(SC-001); montar as 13 visões de uma rodada em ≪ 100 ms no Node.

**Constraints**: host autoritativo; palavra secreta nunca na visão de quem não a escolheu (FR-009);
≥ 320 px sem rolagem horizontal; paisagem baixa sem rolar; teclas ≥ 44 px; sem cores fixas no jogo
(FR-027); animações só com "reduzir movimento" desligado (FR-028); sem `:has()` no layout essencial.

**Scale/Scope**: 1 plugin novo (~3 módulos no núcleo, 1 cliente), banco com ≥ 180 palavras, ~7
arquivos de teste novos; sala de até dezenas de jogadores (meta medida: 12).

Não há itens "NEEDS CLARIFICATION": as decisões técnicas estão em [research.md](./research.md).

## Constitution Check

*GATE: passou antes da pesquisa e de novo depois do desenho.* Constituição JuntaAí v1.2.0.

| Princípio | Atendimento | Situação |
| --- | --- | --- |
| I. Host local autoritativo | O host sorteia a palavra, valida palavras digitadas, aceita palpites na ordem de chegada, conta erros e pontos e decide o resultado. A palavra secreta fica no host (e só no aparelho de quem a escolheu), verificado por teste (SC-003). | ✅ |
| II. Mobile-first, zero instalação | Teclado A–Z com teclas ≥ 44 px em 320 px (6 por linha); paisagem baixa em duas colunas; chute em folha própria para não ocupar a tela; quem cai é pulado e retoma ao voltar, sem perder pontos. Jogadores pelo navegador continuam sem instalar nada. | ✅ |
| III. Jogos como plugins | Par regras (`public/core/games/forca.js` + módulos auxiliares `forca-*.js`) + cliente (`public/games/forca/`); usa só ganchos opcionais já existentes; registro em `index.js` é a única linha fora do jogo. Bingo, Jogo da Velha e a base de partidas não mudam. | ✅ |
| IV. Sem dependências de runtime | Nenhuma biblioteca; normalização com API nativa; desenho da forca em SVG gerado por código. | ✅ |
| V. Conteúdo neutro e livre | Banco de palavras, categorias, textos de "Como jogar" e desenho escritos pelo projeto; sem palavrões, marcas ou nomes de pessoas (FR-004), conferido por teste e aprovado pelo dono (SC-005). | ✅ |
| VI. Testes automatizados | Todas as regras da spec (SC-002), sigilo (SC-003), banco (SC-005) e sorteio (SC-006) com `node --test` antes da entrega. | ✅ |
| Identidade (chaves/IDs) | Nenhuma chave nova; id de jogo `forca`; `applicationId`, NSD e `/api/room` inalterados. | ✅ |

**Resultado**: PASS. Sem violações; "Complexity Tracking" vazio.

*Reavaliação pós-design*: PASS — o design ([data-model](./data-model.md), [contratos](./contracts/))
mantém o host como única fonte de verdade, não altera o contrato de plugins nem a central e não
adiciona dependências.

## Project Structure

### Documentation (this feature)

```text
specs/011-forca/
├── spec.md
├── plan.md                  # este arquivo
├── research.md              # Fase 0
├── data-model.md            # Fase 1
├── quickstart.md            # Fase 1
├── contracts/
│   ├── forca-protocol.md    # ações, visão por destinatário e eventos
│   ├── forca-words.md       # formato e validação de palavras (banco e digitadas), normalização
│   └── forca-ui.md          # telas do jogador, do host ("telão") e garantias de layout
├── checklists/requirements.md
└── tasks.md                 # /speckit-tasks (próximo passo)
```

### Source Code (repository root)

```text
public/core/games/
├── index.js               # registra a Forca no catálogo (import + entrada na lista `plugins`)
├── forca.js               # NOVO — plugin: meta (textos, cor 'sun'), create(ctx, options, deps): fases, ações,
│                          #   visão por destinatário, onPlayerJoin/Leave/Status, placar em ctx.session
├── forca-regras.js        # NOVO — funções puras: normalizar, validar palavra/dica, montar letras,
│                          #   aplicar letra/chute, próxima vez, pontos, vencedores, sorteio sem repetir,
│                          #   "Como jogar" por modo e fonte
└── forca-palavras.js      # NOVO — banco próprio: 6 categorias (id, nome, palavras)

public/games/forca/        # NOVO — cliente
├── client.js              # mount(root, api): jogador, chooser, host ("telão" + controles), "Jogar também"
├── model.js               # funções puras sem DOM: estado do teclado, texto do motivo, rótulo acessível
│                          #   da palavra, texto de anúncio de palpite, grupos de quebra de linha
├── style.css              # só tokens de tema; bloco de paisagem baixa; animações sob reduced-motion
└── icon.svg               # arte própria do cartão (traço da forca + lacunas), cores da paleta 004

tests/
├── forca-regras.test.js   # NOVO — SC-002: acentos/Ç, separadores, repetida, 6 erros, chutes, vez,
│                          #   bloqueio 3 s, pontos por ocorrência, empate, rodízio, validação
├── forca-fixtures.js      # NOVO — utilitários de teste (não é *.test.js): ctx falso que registra avisos
├── forca-plugin.test.js   # NOVO — ctx falso e Hub real: fases, opções, modos, fonte do jogador, pular a vez, cancelar,
│                          #   desconexão/volta, entrada/saída no meio, placar sobrevive a endGame
├── forca-hidden.test.js   # NOVO — SC-003: nenhuma visão/evento/toast vaza a palavra antes do fim
├── forca-palavras.test.js # NOVO — SC-005/SC-006: ≥ 6×30, FR-005, sem duplicatas; 30 rodadas sem repetir
├── forca-load.test.js     # NOVO — SC-001: 12 jogadores, palpite → 13 visões serializadas em < 1 s
├── forca-ui.test.js       # NOVO — model.js (teclado, motivos, rótulos, quebra de linha)
├── catalog-meta.test.js   # caso novo: metadados da Forca (shortDescription ≤ 90, cor válida)
└── e2e/layout.mjs         # checagens da Forca: 320×568, 360×640, 640×360, teclas ≥ 44 px (SC-007)

README.md                  # lista de jogos (na entrega)
PENDENCIAS.md              # P9: Forca entregue (na entrega, regra do repositório)
package.json, package-lock.json, android/app/build.gradle, public/core/api.js,
tests/app-version.test.js  # versão 3.x.0 / versionCode (no release)
```

**Sem mudanças**: `public/core/hub.js`, `public/core/api.js` (fora a versão), `public/core/match/*`,
`public/js/match-ui.js`, `public/js/*.js` da central, `server/*`, `android/*` (fora a versão),
`specs/001-central-jogos-bingo/contracts/game-plugin.md`.

**Structure Decision**: projeto único, layout atual. A regra pura fica num módulo separado do plugin
(`forca-regras.js`) para os testes cobrirem cada regra sem montar a central, e o banco num módulo de
dados (`forca-palavras.js`) que o dono revisa sem ler código. Os dois usam o prefixo `forca-` ao lado
de `forca.js`; só `forca.js` é registrado em `index.js`. A Forca não usa `public/core/match/` nem
`match-ui.js` (feitos para mesas de duas pessoas); ver research, Decisão 1.

## Fases de implementação (para `/speckit-tasks`)

1. **Fundação (bloqueia tudo)**: `forca-regras.js` com testes primeiro (normalização, validação
   FR-005, montagem de letras com separadores, letra com variantes e Ç, chute normalizado); banco
   `forca-palavras.js` + `forca-palavras.test.js`; esqueleto do plugin (`meta`, fases `setup` →
   `playing` → `over`, visão pública), registro em `index.js` e `catalog-meta.test.js`.
2. **US1 — turnos com palavra do banco (MVP)**: sorteio sem repetir (categoria/qualquer), vez na
   ordem da sala com avanço de quem começa, recusa fora da vez, "Pular a vez" do host, 6 erros,
   chute certo/errado, saída da rodada, FR-014, jogador sozinho; cliente: palavra, dica, forca SVG, contador, teclado, chute,
   resultado, mascote "comemorando"; host: opções padrão, "Começar rodada", "Próxima rodada",
   "telão" básico; sigilo (`forca-hidden.test.js`); desconexão no modo turnos (`onPlayerStatus`).
3. **US2 — modo livre**: palpites concorrentes na ordem de chegada, pontos por ocorrência, bloqueio
   de 3 s com `ctx.now` + `ctx.setTimeout` (contagem no cliente), chute certo +3, vencedores por
   pontos com empate compartilhado, pontos mantidos em queda e chute errado.
4. **US3 — palavra de um jogador**: fase `choosing`, sorteio do primeiro, rodízio pulando
   desconectados, validação no host com mensagens, dica opcional, palavra só na visão de quem
   escolheu (e escondida na tela dele, para o caso de tela compartilhada), "Passar a vez de
   escolher", "Usar palavra do banco", queda de quem escolhe, opção indisponível com 1 jogador.
5. **US4 — sessão**: troca de modo/fonte/categoria entre rodadas, placar da sessão em `ctx.session`
   (vitórias, compartilhadas somam 1 a cada), "Cancelar rodada", encerrar jogo com a palavra
   revelada em aviso, "Como jogar" por modo e fonte, "telão" completo.
6. **Polimento**: layout 320 px e paisagem baixa (E2E), contraste nos tokens atuais (e nos dois temas
   se a 007 já estiver entregue), animações sob "reduzir movimento" (e regras da 008 se entregue),
   carga com 12 jogadores, README, emulador, revisão independente, versão no release e validação do
   dono em 2 aparelhos reais (SC-009).

## Complexity Tracking

Sem violações da constituição a justificar.
