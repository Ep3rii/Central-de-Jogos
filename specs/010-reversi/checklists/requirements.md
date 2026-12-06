# Specification Quality Checklist: Reversi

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

- Validação em 2 iterações. Na primeira, o fim da partida estava descrito só como "tabuleiro cheio
  ou sem jogadas"; foram explicitados os três casos (tabuleiro cheio, dois passes seguidos, jogador
  sem peças) no FR-010 e nos Edge Cases, e a regra de toque em casas pequenas ganhou um limiar
  objetivo (casas abaixo de 44 px → escolher + confirmar; FR-016, SC-007).
- Decisões do dono herdadas da spec 003 (modos de partida, computador em 3 níveis, planejamento em
  fatias, FR-013, FR-007a, FR-009, exceção de 44 px, nome genérico) registradas na seção "Decisões do
  dono do produto", com a referência de cada uma.
- Escolhas por padrão (casas marcadas sempre ligadas, dois passos só em casas pequenas, contagem sem
  casas vazias, cor "cream", tabuleiro em tons da paleta, sem coordenadas desenhadas) estão em
  Assumptions para revisão do dono.
- Termos como "nomes de cor do tema", "reduzir movimento" e "aparelho host de referência" descrevem
  comportamento ou condição de teste visível, não tecnologia. As specs 007 e 008 são dependências
  opcionais: o jogo não espera por elas.
- Análise cruzada (`/speckit-analyze`, 2026-12-06), corrigida nos documentos: cor do catálogo
  passou de "mint" para "cream" (com a 009 em "mint" antes dele, "mint" quebraria o teste de
  vizinhos da 006); nomes de cor alinhados ao contrato da 007 (sem `--board-bg`/`--move-hint`
  próprios; ponto da casa marcada em `--highlight-text`, porque `--tint-mint` fica abaixo de 3:1 no
  claro); contraste da peça medido pelo preenchimento **ou** pela borda (regra da 007; sem isso, a
  peça preta no escuro e a branca no claro falhariam o FR-020); FR-015 ajustado ao toque único em
  casas ≥ 44 px (prévia por ponteiro/foco); limiar de tempo da IA no teste baixado para 250 ms em
  Node, coerente com os 2 s no aparelho; mesa reduzida do host por seletor `.match-ui.is-host`, já
  que o tabuleiro não recebe o papel; regra de ajuste dos níveis por par; movimentos da 008
  (`entrar` + `virar`); SC-010 e SC-001 em aparelho real ganharam tarefa (T045).
