# Specification Quality Checklist: Ludo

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

- Validação em 2 iterações. Na primeira: (1) o critério de duração média da partida (15 min) dependia
  do ritmo de animação e do computador e não tinha base nas decisões do dono; trocado por "100% das
  partidas automáticas terminam com vencedor, sem travar" (SC-009); (2) a contagem no placar de um
  lugar passado ao computador no meio da partida era ambígua entre FR-027, US3 cenário 8 e
  Assumptions; agora FR-027 define a regra e os outros dois a citam.
- Decisões do dono herdadas da spec 003 (Clarifications Q1/Q3/Q8, US6, FR-002a, FR-002b, FR-006,
  FR-007, FR-007a, FR-008, FR-009, FR-010, FR-010c, FR-010d, FR-020, Edge Cases, Assumptions,
  SC-006) estão citadas na seção "Decisões do dono do produto"; nenhuma dúvida nova foi aberta.
- Decisão registrada a pedido: o computador para completar lugares entra nesta feature (US3, P2),
  separável da US1.
- Escolhas por padrão, registradas em Assumptions para o dono revisar: ordenação dos níveis com 65%
  e 55% (em vez de 70%), placar "vs. computador" para partidas montadas com computador, terceiro 6
  sem devolver peça, captura sem bônus, captura de todas as peças do adversário numa casa com
  barreiras desligadas, jogada automática quando só há uma opção, peças de quem sai deixam o
  tabuleiro, revanche com rodízio de quem começa, cores Laranja/Amarelo/Verde/Azul, bloco amarelo-sol no
  catálogo (revisão entre specs; antes creme), partida termina no primeiro vencedor.
- Dependências opcionais: features 007 (tema), 008 (animações) e 017 (Dominó, mesas de 2 a 4
  lugares); o jogo não espera por elas.
- Análise cruzada (`/speckit-analyze`) depois das tarefas, sem achado CRITICAL; corrigidos:
  (1) revanche depois de uma saída — o contrato a recusava, mas a spec não dizia e o quickstart a
  pedia logo depois da saída de Ana; agora FR-025, Edge Cases e quickstart (passos 9 e 10) batem;
  (2) casas de saída marcadas só pela cor — FR-013 agora pede seta + marca de forma; (3) `color-mix()`
  nas retas finais, proibido pela 007 no essencial (WebViews antigas) — trocado por camada com
  opacidade; (4) anel e destaques em `--highlight`/`--accent`, que a 007 reserva para preenchimento —
  trocados por `--highlight-text`; (5) `icon.svg` cobrado como "sem cor literal", embora seja arte de
  marca (exceção da 007); (6) SC-001 sem tarefa de medição em aparelhos (T029, T059); (7) caso "peça
  de outra cor" do SC-002 sem regra no modelo; (8) lançamentos do sorteio de quem começa sem regra
  para `sixes`; (9) caminho para o caso de a calibração não alcançar os limites do FR-031 (research,
  Decisão 13).
- Termos como "aparelho host de referência", "reduzir movimento" e "movimentos nomeados" descrevem
  comportamento ou condição de teste já usados nas specs 003, 006 e 008, não tecnologia.
- Revisão entre specs 007–019 (`specs/ROADMAP-007-019.md`): a 017 (Dominó) passou a ser a dona da
  extensão de mesas de 2 a 4; `contracts/match-seats.md` virou a lista de acréscimos do Ludo sobre
  ela, com tabela de correspondência dos nomes antigos, e plano, research, modelo e tarefas usam os
  nomes da 017 (`seatLabels(n, teams)`, `setup = {seats, teams, starter}`, `startRound {players}`,
  `rematchSeats: 'keep'`, `absence: 'skip'` + `setAway(state, seats, out)`, `absenceEnd: 'claim'`,
  mensagens da 017). Cor do catálogo: `sun` (antes creme). Itens continuam marcados.
