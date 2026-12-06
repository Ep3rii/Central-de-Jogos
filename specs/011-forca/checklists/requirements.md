# Specification Quality Checklist: Jogo da Forca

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

- Validação em 1 iteração. Todas as decisões do dono que tocam a Forca vêm da spec 003
  (Clarifications 2026-12-05, US3, FR-014, Assumptions) e estão citadas em "Decisões do dono do
  produto"; nenhuma dúvida pendente.
- Padrões escolhidos sem consulta (registrados em Assumptions e passíveis de revisão pelo dono):
  categorias iniciais e tamanho mínimo do banco (6 × 30), limites de tamanho da palavra (3 a 24
  caracteres, trechos de até 14), dica opcional de até 30 caracteres na palavra digitada, sem limite
  de tempo por palpite, quem cai é pulado (sem prazo de 5 min), placar da sessão por rodadas
  vencidas, boneco da forca sem animação de enforcamento.
- Como a Forca se liga à base de partidas da 003 ou ao modelo do Bingo fica para o
  `/speckit-plan` (Assumptions › Relação com a base de partidas), por ser decisão técnica.
- Termos como "tokens de tema", "reduzir movimento" e "tela do host" descrevem comportamento visível
  e dependências entre specs (007, 008, 006), não tecnologia.
- Cobertura FR → cenários: FR-001/003 (US1-1, US4-1, US4-6); FR-002 (US3-7); FR-004/005/006 (US4-2,
  SC-005, SC-006); FR-007/008/009 (US3-1 a US3-6, SC-003); FR-010 a FR-014 (US1-2 a US1-10, US2-6,
  US2-7); FR-015 a FR-017 (US1-4, US1-6, US1-9, US1-12); FR-018 a FR-020 (US2); FR-021 a FR-026
  (US4-4, US4-5, Edge Cases, SC-007); FR-027/028 (Edge Cases, SC-008); FR-029 (cartão da central,
  contrato 006); FR-030 (SC-001). Pular a vez (FR-003): US1-13.
- Análise cruzada (`/speckit-analyze`, 2026-12-06), corrigida nos documentos: cor do cartão `sun`
  (com `mint` a Forca repetiria o Quatro em Linha na mesma coluna da grade); teclas usadas sem
  `--ok`/`--danger` como cor de texto (sem contraste no tema claro da 007); palavra de quem escolhe
  escondida na própria tela (host em "Jogar também" com painel e jogo lado a lado como "telão");
  `letterOf` recusa letras fora do alfabeto mesmo com base A–Z (`ñ`) e toda entrada passa por `NFC`;
  E2E da palavra mais longa pela fonte "De um jogador"; campos de sessão direto em `ctx.session`;
  avisos registrados no ctx de teste (SC-003); banco de teste por `create(ctx, options, deps)`;
  quem começa quando o anterior saiu (`lastOrder`); rodízio avança só com palavra confirmada;
  precedência dos fins; "Pular a vez" do host; 008 prevalece sobre as durações próprias; SC-006 numa
  sala nova.
