# Specification Quality Checklist: Dominó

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

- Validação em 2 iterações. Na primeira, a regra de quem começa depois de um jogo trancado vencido
  por dupla e a primeira rodada sem nenhuma carroça nas mãos (possível com 2 ou 3 jogadores) não
  tinham resposta testável; foram decididas por padrão e registradas em FR-003, FR-004 e
  *Assumptions*. Na segunda, todos os itens passaram.
- Todas as decisões do dono que tocam o Dominó vêm da spec 003 (Clarifications de 2026-12-05,
  US6, FR-002a, FR-005, FR-008, FR-009, FR-019, Assumptions) e estão citadas em "Decisões do dono do
  produto"; nenhuma dúvida nova foi aberta.
- Sem computador (003 › US8 e Assumptions › Computador): registrado em FR-027, *Assumptions* e
  *Out of Scope*.
- A extensão genérica da base de partidas (FR-028: 2 a 4 assentos, duplas, várias rodadas, modos
  "uma mesa" e "mesas simultâneas") é requisito de comportamento; o desenho técnico fica para o
  `/speckit-plan`.
- Termos como "reduzir movimento", "tema" e "leitor de tela" descrevem comportamento visível ao
  usuário, não tecnologia.
- Análise cruzada (`/speckit-analyze`, 2026-12-06), corrigida nos documentos: (1) com 4 jogadores a
  ordem da mesa alterna as duplas, mas passes e pulos podem fazer dois parceiros jogarem seguidos —
  FR-005, US3 cenário 3, invariante do data-model e T035/T042 deixaram de exigir "a vez sempre
  alterna"; (2) nomes da extensão da base diferentes dos da spec 018 (Ludo): regra "vale o que já
  estiver na `main`" e tabela de correspondência (research, Decisão 2; T001); (3) versões 3.3.0 e
  3.4.0 reservadas para a 007 e a 008; (4) papéis de cor da 007 e funções de movimento da 008 com os
  nomes reais dos contratos delas; (5) SC-007 ganhou conferência em T051; (6) "Jogar de novo" depois
  que alguém saiu da sala; (7) rótulo "Meta da partida" para não repetir "Modo de partida" do
  `match-ui`; (8) o percurso da vez termina testando quem acabou de jogar. Todos os itens acima
  continuam marcados.
- Revisão entre specs 007–019 (`specs/ROADMAP-007-019.md`): a 017 é a dona da extensão de mesas de
  2 a 4 e vem antes do Ludo (sem a regra "vale o que estiver na `main`"); `texts.win` aceita a
  função `(outcome, table)` como acréscimo ao texto fixo criado pela 009. Itens continuam marcados.
