# Specification Quality Checklist: Xadrez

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

- Validação em 2 iterações. Na primeira: o cenário 2 da US3 descrevia o início do relógio de forma
  contraditória (corrigido para a regra do FR-022); o cenário 8 da US2 usava um limite de aviso
  diferente do FR-016 (alinhado: aviso quando faltam 10 lances ou menos para os 50 ou os 75); os
  rótulos de grupo dos requisitos viraram subtítulos.
- Decisões do dono herdadas da spec 003 (Clarifications Q1, Q3 e Q4; US7; US8; FR-007a, FR-008,
  FR-009, FR-010a, FR-010c, FR-010d, FR-021; Edge Cases; Assumptions) estão citadas na seção
  "Decisões do dono do produto"; nenhuma dúvida nova foi aberta.
- Escolhas por padrão, registradas em Assumptions para o dono revisar: relógio sem acréscimo e só
  entre pessoas; início do relógio com o primeiro lance das brancas livre (FR-022); critério de
  "sem material para mate" no tempo esgotado decidido pelo material (só rei, ou só bispos de uma cor
  dos dois lados), sem analisar bloqueios de peões; empate automático só nos quatro casos de material
  insuficiente da 003; roque feito movendo o rei; lista de lances em notação com letras em
  português; cor laranja no catálogo (revisão entre specs; antes creme); motor do computador próprio.
- Termos como "aparelho host de referência", "reduzir movimento", "notação algébrica" e "LICENSE"
  descrevem comportamento, condição de teste ou regra do projeto já usados nas specs 003, 006 e na
  constituição, não tecnologia.
- A contagem de lances legais em posições de referência (SC-002) é um critério de verificação das
  regras, independente de como o motor é feito.
- Dependências opcionais: features 007 (tema), 008 (animações) e 013 (proposta de empate e
  desistência na base); o jogo não espera por elas.
- Análise cruzada (`/speckit-analyze`, 2026-12-06): a Assumption sobre o início do relógio
  contradizia a FR-022 (alinhada à FR-022); o critério de tempo esgotado sem material para mate
  passou a cobrir também os bispos de uma só cor, como pede a 003 (US7 cenário 4); novo caso-limite
  para o jogador que não faz o primeiro lance com relógio. Plano, contratos e tarefas foram alinhados
  ao contrato de proposta de empate da 013 (`drawOffer: true`, `detail.cause`, mensagens da 013) e
  passaram a dar ao computador os direitos de roque e *en passant*.
- Revisão entre specs 007–019 (`specs/ROADMAP-007-019.md`): tokens de tabuleiro trocados pelos
  nomes da 007 (`--board-cell`, `--board-cell-alt`, `--piece-*-edge`, papéis de destaque), sem
  token global próprio; relógio com `contarTempo` da 008; cor do catálogo `orange` (antes creme,
  que repetiria o Dominó). Itens continuam marcados.
