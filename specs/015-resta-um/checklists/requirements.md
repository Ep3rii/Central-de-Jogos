# Specification Quality Checklist: Resta Um

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-06
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- Validação em 1 iteração: todos os itens passam.
- Decisões do dono herdadas da spec 003 (modos corrida e livre, regras do FR-017, classificação da
  US5, reconexão do FR-009, placar do FR-008, sem computador, regra de telas pequenas) citadas na
  seção "Decisões do dono do produto (herdadas da spec 003)".
- Escolhas por padrão, registradas em Assumptions e a confirmar com o dono: modo padrão corrida,
  tempo-limite 3/5/10 min ou sem limite (padrão 5), contagem de 3 s, encerrar a qualquer momento com
  confirmação, desfazer ilimitado na corrida, quem chega no meio da corrida só assiste ao ranking.
- Termos como "host", "tema", "reduzir movimento" e "Jogar também" descrevem comportamento visível
  ao usuário e nomes já usados no produto, não tecnologia.
- Dependências das specs 007 (tema) e 008 (animações) são não bloqueantes: o jogo usa as cores do
  tema e as regras de animação quando existirem, e o comportamento atual da 006 enquanto não existirem.
- Análise cruzada (/speckit-analyze, 2026-12-06), corrigida nos documentos: (1) na corrida, encerrar
  com pulo possível passou a ser "desistir" e vale como "não concluiu" (antes dava brecha para
  passar à frente de quem ainda jogava; segue a 003 › FR-017), e "sem movimentos" no fim do tempo
  conta como concluído; (2) valores da opção `limit` como texto (o formulário do host envia texto e
  `normalizeOptions` compara com `===`); (3) prazos da corrida conferidos com `ctx.now()` em toda
  ação e visão, testáveis com relógio simulado e `t.mock.timers`; (4) no livre, tabuleiro para todo
  jogador da sala (inclusive desconectado) e criação sob demanda, já que o hub não chama
  `onPlayerJoin` na reconexão; (5) "Encerrar corrida" na contagem cancela sem resultado; (6) SC-004
  ganhou verificação na aprovação em aparelho real (T047, quickstart › Manual 11); (7) exceção de
  44 px estendida à paisagem baixa no Complexity Tracking; (8) desempate de `bestPerfect` no placar.
