# Roteiro das specs 007 a 019

Versão atual: **3.2.2** (`versionCode` 15), app só no tema escuro. Este roteiro reúne as 13 specs
prontas (especificação, plano, pesquisa, modelo de dados, contratos, quickstart, tarefas e checklist)
e o resultado da revisão de consistência entre elas. Nenhuma foi implementada: cada uma espera a
ordem do dono do produto e segue o fluxo Spec Kit (`/speckit-implement`), com `npm test` verde e
`PENDENCIAS.md` atualizado a cada commit.

## Visão geral

| Spec | O que é | Depende de | Tarefas | Prioridade sugerida |
| --- | --- | --- | --- | --- |
| [007](./007-tema-claro-escuro/spec.md) Tema claro e escuro | Automático/Claro/Escuro salvo no aparelho, sem piscar; amarelo-sol visível nos dois temas (faixa da marca); cores só por tokens; barras do Android e abertura seguindo o tema. Fecha a **P16**. | 003, 004, 005, 006 (008 só coordenação) | 44 | **1 — Alta** |
| [008](./008-animacoes/spec.md) Animações | Sistema único de movimento (durações, curvas, movimentos nomeados em `/js/motion.js`) na central, lobby, Bingo, Jogo da Velha e jogos 009–019; opção "Reduzir animações" junto do tema. Atende a **P19**. | 003–007 | 45 | **2 — Alta** |
| [009](./009-quatro-em-linha/spec.md) Quatro em Linha | Grade 7×6 com gravidade, 2 jogadores nos 3 modos da base, computador fácil/médio/difícil. Cria `texts.win` no `match-ui`. | 003, 006, 007, 008 | 40 | 3 — Alta (primeiro jogo) |
| [010](./010-reversi/spec.md) Reversi | 8×8 com viradas, passe automático, computador em 3 níveis, jogada em dois passos em telas pequenas. | 003, 006–009 | 45 | 4 — Média |
| [011](./011-forca/spec.md) Forca | Jogo da sala toda (ou sozinho): banco próprio por categoria ou palavra de um jogador em rodízio, turnos ou livre, placar e telão no host. | 007–010 | 60 | 5 — Média |
| [012](./012-quiz/spec.md) Quiz | Perguntas no celular de cada um, pontos por acerto e rapidez, placar a cada pergunta, pódio com o mascote, banco próprio de 300+ perguntas e perguntas da festa. **Pedido direto do dono (P9).** Cria `api.hostPlayerId()`. | 003, 005, 006 (007/008 sem bloqueio) | 74 | 6 — **Alta** (ver alternativa abaixo) |
| [013](./013-damas/spec.md) Damas | 8×8, variantes oficial (CBD) e caseira, empates automáticos, computador em 3 níveis. **Dona da proposta de empate** na base e do gancho `texts.outcome`. | 003, 006–008 | 58 | 7 — Média |
| [014](./014-batalha-naval/spec.md) Batalha Naval | 10×10, posicionamento simultâneo, informação oculta filtrada no host, computador em 3 níveis. **Dona de `waitingOn`/`info`** na base. | 007–009, 013 | 63 | 8 — Média |
| [015](./015-resta-um/spec.md) Resta Um | Quebra-cabeça de 33 casas, corrida com ranking ao vivo ou modo livre. **Dona da base de quebra-cabeças** (`puzzle-game.js`, `race.js`, `puzzle-ui.js`). | 003, 006–008 | 47 | 9 — Média |
| [016](./016-sudoku/spec.md) Sudoku | 9×9 com desafios próprios de solução única em 3 níveis, lápis, conflitos, corrida e livre. Acrescenta campos opcionais à base da 015 e `sliced.js`. | 003, 005–008, **015** | 73 | 10 — Média |
| [017](./017-domino/spec.md) Dominó | Duplo-seis de 2 a 4 (duplas com 4), mãos ocultas, compra do monte, "6 rodadas" ou "100 pontos". **Dona da extensão de mesas de 2 a 4.** | 003, 006–008, 014 (rebase) | 64 | 11 — Média |
| [018](./018-ludo/spec.md) Ludo | 2 a 4 por mesa, dado no host, barreiras opcionais, computador completando lugares. Só acrescenta à extensão da 017. | 003, 004, 006–008, **017** | 63 | 12 — Baixa |
| [019](./019-xadrez/spec.md) Xadrez | Regras oficiais completas, relógio opcional, computador em 3 níveis. Cria o relógio na base; usa a proposta de empate da 013. | 003, 006–008, **013** | 73 | 13 — Baixa |

Total: **749 tarefas**. Prioridade "Alta" = fecha uma pendência aberta pelo dono ou valida uma base
nova; "Baixa" = jogos mais longos ou que dependem de várias bases anteriores.

## Ordem recomendada de implementação

**007 → 008 → 009 → 010 → 011 → 012 → 013 → 014 → 015 → 016 → 017 → 018 → 019** (a ordem numérica).

1. **Tema (007) antes de tudo.** É o retorno mais forte do dono ("sombrio", "só 2 das 3 cores") e
   define os nomes de cor que todos os jogos usam. Com a 007 na `main`, nenhum jogo precisa do bloco
   de reserva de tokens no `app.css` nem de apelidos com valor de reserva, e cada jogo já sai com
   os dois temas testados.
2. **Animações (008) logo depois.** Fecha a P19 e entrega `/js/motion.js`; os jogos passam a usar os
   movimentos nomeados direto, sem a animação CSS provisória de cada spec. A 008 reaproveita a
   folha "Aparência" e a preferência criadas pela 007 (`registerAppearanceSection`).
3. **Quatro em Linha (009) como primeiro jogo.** É o jogo novo mais simples sobre a base de partidas
   que já existe (só cria `texts.win`), então valida de ponta a ponta o padrão "tokens da 007 +
   movimentos da 008 + plugin + computador" antes de qualquer base nova.
4. **Reversi (010)** repete o padrão com tabuleiro 8×8 e confirmação em dois passos, que Damas e
   Xadrez reaproveitam como ideia.
5. **Forca (011) e Quiz (012)** são os dois jogos da sala toda (como o Bingo). O Quiz é o pedido
   direto do dono e não depende de nenhum outro jogo. **Alternativa**: se o dono quiser o Quiz mais
   cedo, ele pode vir logo depois da 008; nesse caso a cor e a posição no catálogo têm de ser
   revistas (ver "Cores do catálogo") e as versões seguem a ordem real de entrega.
6. **Damas (013)** cria a proposta de empate na base e o gancho `texts.outcome`, que o Xadrez usa.
7. **Batalha Naval (014)** cria `waitingOn`/`info` (fase simultânea e segredo por assento).
8. **Resta Um (015) antes do Sudoku (016)**: o Resta Um é a dona da base de quebra-cabeças e a
   valida com regras simples; o Sudoku só acrescenta campos opcionais (níveis, segredo, preparo em
   fatias, pausa).
9. **Dominó (017) antes do Ludo (018)**: o Dominó é o dono da extensão de mesas de 2 a 4 (sem
   computador); o Ludo acrescenta o computador misto e a reivindicação pelo último ativo.
10. **Xadrez (019) por último**: o maior motor de regras e de computador, sobre a proposta de empate
    da 013, com o relógio novo na base.

A P2 (build de release e Play Store) é independente destas specs e pode ser intercalada a qualquer
momento, de preferência logo depois da 007 e da 008, para publicar com o tema e as animações.

## Infraestrutura compartilhada: quem é dono

Regra: a spec mais cedo na ordem é a dona; as seguintes dependem dela, usam os mesmos nomes e só
acrescentam campos **opcionais** (padrão = comportamento anterior, suítes anteriores sem alteração).

| Peça compartilhada | Dona | Usada/estendida por |
| --- | --- | --- |
| Tokens de cor (`app.css` entre `tema:início`/`tema:fim`), `tests/theme-tokens.test.js` | 007 | Todos os jogos: só nomes de [theme-tokens](./007-tema-claro-escuro/contracts/theme-tokens.md); apelidos locais (`--q-*`, `--damas-*`, `--naval-*`, `--xz-*`, `--sdk-*`) só apontam para eles; cor que faltar é proposta no contrato da 007. Se um jogo sair antes da 007, os mesmos nomes entram num bloco de reserva no `:root` (criado pela 010 › T004; 018 › T024 e 019 › T021 só completam) que a 007 absorve. |
| `appearance.js` (botão e folha "Aparência") e scripts de boot | 007 (tema) e 008 (movimento), quem vier primeiro cria; a outra estende | — |
| `/js/motion.js`, `/js/motion-core.js`, tokens `--dur-*`/`--ease-*` | 008 | Todos os jogos, pelos nomes da tabela "Uso esperado" de [motion-api](./008-animacoes/contracts/motion-api.md). |
| `match-ui` › `texts.win` (texto fixo) | 009 | 014 (texto), 018 (texto), 017 (aceita também função `(outcome, table)`). |
| `match-ui` › `texts.outcome` e proposta de empate (`rules.drawOffer`, `tests/match-draw-offer.test.js`) | 013 | 019. |
| `api.hostPlayerId()` no painel do host | 012 | — |
| `waitingOn`, `info` no `viewFor`, `waiting` na visão; `cpu.js` age pelo assento de computador esperado | 014 | 017 rebaseia sobre ela (extensões independentes no mesmo arquivo). |
| Base de quebra-cabeças (`puzzle-game.js`, `race.js`, `puzzle-ui.js`, `.puzzle-*`) | 015 | 016 (campos opcionais, `sliced.js`). |
| Mesas de 2 a 4 (`minSeats`, `modes`, `seatLabels(n, teams)`, `setup`, `drawGroups`/`groupSizes`, `absence: 'skip'` + `setAway`, `rematchSeats`, `winners`, intervalo) | 017 | 018 (acréscimos em [018 › match-seats](./018-ludo/contracts/match-seats.md)). |
| Relógio na base (`rules.clock`), `ai.limitMs` no `cpu.js` | 019 | — |
| `tests/match-fixtures.js` (`seeded`, "Rápido", `fakeCtx`) | já existe | 017 acrescenta "Roda"; 018 `dieRandom`; 019 relógio no "Rápido". Só acréscimos. |

Ordem das mudanças em `public/core/match/turn-game.js`: 013 (empate) → 014 (`waitingOn`) → 017
(mesas de 2 a 4) → 018 (acréscimos) → 019 (relógio). Cada uma entra com as suítes das anteriores
verdes.

**Sem base comum, de propósito**: a Forca e o Quiz têm fluxos diferentes demais para uma "base da
sala toda" agora; cada computador (`quatro.js`, `reversi.js`, `damas-ai.js`, `naval-ai.js`,
`ludo-ai.js`, `xadrez-ai.js`) usa a representação do próprio jogo, sem módulo genérico de busca;
os bancos (`forca-palavras.js`, `public/core/quiz/bank.js`, `sudoku-banco.js`) são independentes.
Um módulo comum pode ser extraído depois, se dois jogos repetirem código de verdade.

## Cores do catálogo

Ordem do catálogo = ordem das specs (cada jogo se registra em `public/core/games/index.js` na sua
posição numérica). Regra da 006 (`gameColor` e `tests/catalog-meta.test.js`): vizinhos seguidos e a
dois passos (mesma coluna na grade de 2) nunca repetem a cor. A tabela vale para o catálogo final e
para cada etapa da ordem recomendada.

| Posição | Jogo | Cor | `playersLabel` | `shortDescription` |
| --- | --- | --- | --- | --- |
| 0 | Bingo | sun | (atual) | (atual) |
| 1 | Jogo da Velha | orange | (atual) | (atual) |
| 2 | 009 Quatro em Linha | mint | Em duplas por mesa ou contra o computador | Solte as peças e forme quatro em linha antes do adversário. |
| 3 | 010 Reversi | cream | Em duplas por mesa ou contra o computador | Vire as peças do adversário e termine com mais peças no tabuleiro 8×8. |
| 4 | 011 Forca | sun | Sozinho ou com a sala toda | Adivinhe a palavra letra por letra antes de completar a forca. |
| 5 | 012 Quiz | mint | Para quantos quiserem | Perguntas no celular de cada um: acerte rápido para subir no placar. |
| 6 | 013 Damas | cream | Em duplas por mesa ou contra o computador | Damas 8×8 na regra oficial ou caseira, com computador. |
| 7 | 014 Batalha Naval | sun | Em duplas por mesa ou contra o computador | Esconda sua frota e afunde a do adversário, tiro a tiro. |
| 8 | 015 Resta Um | orange | Cada um no seu celular, em corrida ou no seu ritmo | Pule as peças e deixe só uma, no centro do tabuleiro. |
| 9 | 016 Sudoku | mint | Cada um na sua grade, em corrida ou no seu ritmo | Complete a grade 9×9 sem repetir números, em corrida com a turma. |
| 10 | 017 Dominó | cream | De 2 a 4 por mesa; com 4, em duplas | Encaixe as peças pelas pontas e bata antes dos outros. |
| 11 | 018 Ludo | sun | De 2 a 4 por mesa, com o computador completando lugares | Corrida com dado: leve suas quatro peças ao centro. |
| 12 | 019 Xadrez | orange | Em duplas por mesa ou contra o computador | O clássico de estratégia, com relógio opcional e computador em três níveis. |

Todas as frases curtas têm até 90 caracteres, uma frase, terminando em ponto. **Se a ordem real de
entrega for outra** (ex.: Quiz antes do Quatro em Linha), o jogo que chega usa a primeira de `sun`,
`orange`, `cream`, `mint` diferente das duas cores anteriores e da seguinte já presentes, e esta
tabela é atualizada no mesmo commit.

## Versões

Uma versão MINOR por spec entregue, `versionCode` sempre +1, mesma chave de assinatura (instala por
cima). A 3.3.0 é da 007 e a 3.4.0 da 008; nenhum jogo usa esses números. Na ordem recomendada:

| Spec | 007 | 008 | 009 | 010 | 011 | 012 | 013 | 014 | 015 | 016 | 017 | 018 | 019 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Versão | 3.3.0 | 3.4.0 | 3.5.0 | 3.6.0 | 3.7.0 | 3.8.0 | 3.9.0 | 3.10.0 | 3.11.0 | 3.12.0 | 3.13.0 | 3.14.0 | 3.15.0 |
| `versionCode` | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 |

As specs dos jogos dizem "3.x.0 (definida no release)": o número final é o da tabela se a ordem for
mantida; se o dono mudar a ordem, os números seguem a ordem real de entrega (próxima MINOR livre) e
a troca é registrada em `PENDENCIAS.md`.

## O que esta revisão mudou nas specs

- **018 Ludo**: deixou de definir a extensão de mesas de 2 a 4 com nomes próprios. A
  [match-seats](./018-ludo/contracts/match-seats.md) virou a lista de acréscimos sobre a da 017,
  com tabela de correspondência; plano, research, modelo, spec e tarefas (T002, T004–T012) usam os
  nomes e as mensagens da 017. Acréscimos opcionais: `setup.starter` + `starterOf`, `random` em
  `applyMove`, `setAway(state, seats, out)`, `absenceEnd: 'claim'`, computador misto.
- **017 Dominó**: dona da extensão, sem a regra "vale o que estiver na `main`"; `texts.win` como
  acréscimo à opção da 009 (texto fixo ou função).
- **015/016**: o Resta Um é o dono da base de quebra-cabeças; o Sudoku depende dele (a "situação B"
  só vale fora da ordem).
- **019 Xadrez**: tokens de tabuleiro próprios (`--board-light`, `--board-check`…) trocados pelos
  nomes da 007; relógio com `contarTempo` da 008.
- **009 Quatro em Linha**: empate com `entrar(dim)` da 008 (a 008 removeu a transição CSS); a
  versão nunca usa a 3.4.0 da 008.
- **012 Quiz**: movimentos nomeados da 008 citados no contrato de interface e em T065; registro na
  posição numérica.
- **Cores**: 015 `orange`, 016 `mint` (antes indefinidas), 018 `sun` e 019 `orange` (antes creme,
  que repetiria vizinhos); 010 › T015 dizia `mint` em vez de `cream`.
- **Registro no catálogo**: 010, 011, 012 e 013 passam a registrar na posição numérica.
- **Versões**: 011, 012 e 018 também reservam a 3.4.0 para a 008.

## Perguntas em aberto para o dono

Decisões tomadas por padrão nas specs que o dono pode querer rever antes da implementação.

**Geral**

- Manter a ordem numérica ou trazer o Quiz logo depois da 008 (muda cores e versões)?
- Intercalar a P2 (Play Store) depois da 007/008?

**007 Tema**

- Padrão "Automático" (segue o sistema); no tema claro o X do Jogo da Velha (`#B23A12`) e o O
  (`#8A5A00`) têm luminância parecida (diferem em tom e forma).
- No navegador, a escolha de tema fica salva por endereço da sala: se o IP do host mudar, volta ao
  Automático.
- Aprovação do "não parece mais sombrio" (SC-009) é julgamento do dono em aparelho.

**008 Animações**

- 300 ms para a interface e até 600 ms nos jogos; "Reduzir animações" desligado por padrão
  (segue o aparelho); troca de tema instantânea (sem transição de cor).
- A fluidez do painel do host com 4 mesas é conferida só à mão.

**009 Quatro em Linha**

- Pesos e teto de busca do computador (150 000 nós, profundidade 8) são pontos de partida a
  calibrar no aparelho; a busca é síncrona e pode atrasar outras mesas por até ~500 ms.

**010 Reversi**

- Séries do computador deixam o `npm test` 1–2 min mais lento (série completa separada).
- Possível anúncio duplo no leitor de tela (região própria + linha de vez da base).

**011 Forca**

- Sem tolerância quando quem está na vez (ou quem escolhe a palavra) cai: a vez passa na hora; o
  host tem "Pular a vez".
- Modo livre: "vale o primeiro que chegar" dá pequena vantagem ao host que joga no próprio aparelho.
- Lista de palavras do banco precisa da aprovação do dono.

**012 Quiz**

- Padrões: 10 perguntas, 20 s cada, aviso de 3 s, avanço automático de ~8 s, 500 a 1000 pontos por
  acerto, tolerância de rede de 0,5 s.
- O banco viaja no APK e é público (a garantia contra cola é de protocolo); host que joga no
  aparelho tem atraso quase nulo.
- Pular uma pergunta ainda no aviso a marca como usada.
- Revisão de conteúdo das 300+ perguntas pelo dono.

**013 Damas**

- O contador de "20 lances só com damas" aparece assim que começa, mesmo com pedras no tabuleiro.
- Final de damas automático só para 1–2 damas contra 1 dama sem pedras (decisão da 003).

**014 Batalha Naval**

- Rascunho de posicionamento não confirmado se perde ao recarregar a página (não é guardado no host).
- Rótulos dos assentos "Frota A" / "Frota B".

**015 Resta Um**

- Host que também joga vê o ranking ao vivo enquanto corre.
- Quem estava desconectado no início da corrida vira espectador, mesmo voltando segundos depois.
- Corrida sem limite fica presa a um participante que não volta até o host encerrar.

**016 Sudoku**

- O painel do modo livre no host mostra nível, tempo e resolvidos (sem ranking).
- Faixas de números dados por nível são calibradas na implementação.

**017 Dominó**

- Sem computador (decisão herdada); cor creme; rótulo "Meta da partida" para "6 rodadas" / "100
  pontos".

**018 Ludo**

- Limites de força do computador 65%/55% (a 003 pede 70% só para jogos de duas pessoas).
- Com barreiras ligadas pode haver bloqueio longo; medido pelas séries, sem regra extra.
- Cor do catálogo mudou de creme para amarelo-sol nesta revisão.

**019 Xadrez**

- Com o host em segundo plano, o relógio de quem está na vez continua contando.
- Orçamento do computador difícil (350 mil nós, ≤ 4,1 s) depende da medição no aparelho.
- Posições mortas só por estrutura (peões travados) e a reivindicação "anunciando o lance" não são
  detectadas.
- Cor do catálogo mudou de creme para laranja nesta revisão.
