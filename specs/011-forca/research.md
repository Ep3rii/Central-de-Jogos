# Research: Jogo da Forca

Levantamento no código da 3.2.2 (`public/core/hub.js`, `public/core/games/bingo.js`,
`public/core/games/velha.js`, `public/core/match/*`, `public/js/match-ui.js`, `public/js/games.js`,
`public/js/host.js`, `public/js/host-player.js`, `public/js/icons.js`, `public/js/platform.js`,
`public/css/app.css`, `tests/match-load.test.js`, `tests/e2e/layout.mjs`) e nas specs
[003](../003-jogos-classicos/), [006](../006-polimento-central/), [007](../007-tema-claro-escuro/) e
[008](../008-animacoes/).

## Decisão 1 — Relação com a base de partidas: modelo do Bingo, com os ganchos da 003

- **Decision**: a Forca é um plugin próprio (`create(ctx, options)` escrito no próprio jogo, como o
  Bingo), **não** usa `createTurnBasedGame` nem `public/core/match/` nem `public/js/match-ui.js`. Ela
  reaproveita da feature 003 apenas os membros opcionais que a central já oferece a qualquer jogo:
  - `onPlayerStatus(player)` → pular a vez de quem caiu, retomar quando volta, passar o papel de quem
    escolhe a palavra;
  - `ctx.now()` → bloqueio de 3 s do modo livre testável com relógio simulado;
  - `ctx.session` → placar da sessão, histórico de palavras sorteadas e rodízio de quem escolhe,
    preservados entre `endGame` e `startGame` (FR-006, FR-023). A central já entrega um objeto por
    jogo, então os campos ficam direto nele (`ctx.session.wins`, `.used`, …), como o
    `session.scoreboard` da base de partidas.
  
  `holdsPlayer` **não** é implementado: a Forca não segura ninguém na sala (spec, Assumptions ›
  "Reconexão"); quem fica desconectado mais de `REMOVE_AFTER.game` (5 min) é removido pela central e
  tratado como saída (`onPlayerLeave`).
- **Rationale**: a base de partidas é feita para mesas de 2 assentos (sorteio de pares, revanche com
  troca de assento, prazo de 5 min, computador, modos `tables`/`host`/`queue`), tudo o que a
  FR-014 da 003 exclui da Forca. A Forca é uma rodada única para N pessoas, com papel especial (quem
  escolhe) e dois modos de palpite — o formato do Bingo. Os ganchos opcionais já existem e são
  retrocompatíveis, então **nenhuma linha muda na central**.
- **Alternatives considered**: (a) módulo de regras de turnos com `seats: N` — a base supõe 2
  assentos, revanche e computador em muitos pontos (`tables.js`, `cpu.js`, `match-ui.js`); forçar
  N assentos mexeria no Jogo da Velha. (b) Criar agora uma "base de jogos da sala toda" compartilhada
  com o Quiz (spec 012) — abstração prematura: os dois jogos têm fases e regras diferentes; se o plano
  da 012 identificar trechos iguais (placar de vitórias em `ctx.session`, "Como jogar"), extrair
  depois, com os dois jogos já testados.

## Decisão 2 — Opções: no próprio jogo, não no formulário de início

- **Decision**: `meta.options = []` (como o Jogo da Velha). Ao iniciar a Forca, o jogo abre na fase
  `setup` com as opções padrão já marcadas (turnos, banco, "Qualquer categoria") e o host toca
  "Começar rodada". As mesmas opções aparecem no fim de cada rodada (fase `over`) antes de "Próxima
  rodada". Ação do host: `setOptions` (parcial) e `startRound`.
- **Rationale**: o formulário de início da central (`OptionSpec`) é estático: não consegue deixar
  "Palavra de um jogador" indisponível com menos de 2 jogadores conectados (FR-002, US3 cenário 7)
  nem ser reaberto entre rodadas (FR-003). Um único painel de opções no jogo cobre início e entre
  rodadas. SC-004 (< 1 min) continua fácil: iniciar a Forca + "Começar rodada".
- **Alternatives considered**: `OptionSpec` no início + painel entre rodadas (dois lugares para a
  mesma escolha e a opção do jogador sem a regra dos 2 jogadores na primeira rodada).

## Decisão 3 — Módulos: regras puras, banco de palavras e plugin separados

- **Decision**: `public/core/games/forca-regras.js` (funções puras, sem `ctx`),
  `public/core/games/forca-palavras.js` (só dados) e `public/core/games/forca.js` (plugin que usa os
  dois). Só `forca.js` é registrado em `index.js`.
- **Rationale**: SC-002 pede cobertura de cada regra; funções puras são testadas sem a central. O
  banco é revisado pelo dono (SC-005) sem ler lógica. A constituição (III) pede o par
  `public/core/games/<id>.js` + `public/games/<id>/`: `forca.js` continua sendo a entrada; os
  auxiliares com prefixo `forca-` são detalhes internos do jogo.
- **Alternatives considered**: tudo em `forca.js` (~600 linhas, difícil de revisar); pasta
  `public/core/games/forca/` (muda o padrão de caminhos usado pelos outros jogos).

## Decisão 4 — Letras, acentos e separadores

- **Decision**:
  - Alfabeto aceito numa palavra: `A–Z`, `Á À Â Ã É Ê Í Ó Ô Õ Ú Ü Ç`, espaço e hífen (FR-005).
    Entrada digitada: `normalize('NFC')` (alguns teclados enviam o acento como caractere
    combinante separado), `trim()` das pontas, `toUpperCase()`, validação; nada de corrigir sozinho
    o meio da palavra (espaços repetidos são recusados com mensagem, não colapsados).
  - Letra base de cada caractere: `ch.normalize('NFD')[0]` (Ç → C, Ã → A, Ü → U). A palavra vira uma
    lista de caracteres `{ ch, base, sep }`; separadores (`' '`, `'-'`) nascem revelados.
  - Palpite de letra: depois de `normalize('NFC')` e `trim()`, exatamente um caractere **do alfabeto
    aceito** (A–Z ou uma das variantes da tabela de forca-words.md, maiúscula ou minúscula); é
    convertido para a base (um "ã" enviado pela API vale "A"). Qualquer outro caractere, mesmo com
    base em A–Z (ex.: "ñ", "è"), → recusa "Escolha uma letra de A a Z.". Acerto revela todo
    caractere com aquela base (FR-011).
  - Chute da palavra: `normalize('NFD')`, remove marcas combinantes (`̀-ͯ`), maiúsculas,
    remove espaços e hífens; compara com a palavra secreta normalizada do mesmo jeito (FR-013).
    Chute vazio depois de normalizar → "Digite a palavra para chutar."; mais de 40 caracteres →
    recusa sem erro.
- **Rationale**: `normalize` é nativo no Node e nas WebViews; a regra é igual no host e nos testes.
- **Alternatives considered**: tabela manual de equivalências (mais código, mesmo resultado).

## Decisão 5 — Modo turnos: ordem, vez, pausa

- **Decision**:
  - **Ordem** da rodada = ordem da sala (`ctx.players()`, já ordenada por entrada) no início da
    rodada, sem quem escolheu a palavra; quem entra no meio vai para o fim (FR-016).
  - **Quem começa**: o primeiro da ordem na primeira rodada; depois, o jogador seguinte (na ordem
    atual) ao que começou a rodada anterior (`session.lastStarterId`; se ele saiu, o seguinte a ele em
    `session.lastOrder`), pulando quem não pode.
  - **Próxima vez**: avança na ordem, pulando quem está fora (chute errado) ou desconectado.
  - **Pausa**: se nenhum jogador que pode adivinhar está conectado, mas ainda há quem possa
    (desconectado), `turn = null` e `paused = true`; o contador de erros não muda. Quem volta retoma
    a vez a partir do ponto em que a rodada parou (o primeiro conectado depois do último que jogou).
  - **Queda durante a própria vez** (`onPlayerStatus` com `connected: false`): a vez passa.
  - **Sem limite de tempo** por palpite (spec, Assumptions); para quem está conectado mas parado, o
    host tem a ação `skipTurn` ("Pular a vez": a vez avança sem erro, FR-003) e, em último caso,
    "Cancelar rodada".
- **Rationale**: FR-015/016/017 e edge cases da spec.

## Decisão 6 — Modo livre: ordem de chegada, pontos e bloqueio de 3 s

- **Decision**:
  - O host processa as ações uma a uma (o núcleo é JavaScript de um fio só): a "primeira que chega" é
    a primeira ação processada; a segunda com a mesma letra recebe "Essa letra já foi usada." sem erro
    nem bloqueio (FR-018).
  - Letra certa: `+ocorrências` pontos para quem enviou (FR-019). Letra errada: 1 erro e
    `lockedUntil[id] = ctx.now() + 3000`; o plugin agenda `ctx.setTimeout(ctx.update, 3000)` para
    reabrir o teclado. Palpites antes do prazo: "Aguarde N s." com N = segundos restantes arredondados
    para cima (o texto da spec, "Aguarde 3 s", é o caso logo após o erro).
  - A visão leva `me.lockMs` (ms restantes no momento da montagem); o cliente faz a contagem local a
    partir dele, sem depender do relógio do aparelho.
  - Chute certo: +3 pontos, palavra completa, rodada termina. Chute errado: 1 erro, jogador fora,
    **mantém os pontos** e continua concorrendo à vitória pelos pontos.
  - Fim com palavra completa: vencem todos com o maior total (empate = vitória compartilhada) entre
    os jogadores ainda na sala (FR-020). Fim por 6 erros ou sem quem adivinhar: sem vencedor.
  - Quem cai mantém os pontos; quem sai da sala sai do placar da rodada.
- **Rationale**: FR-018–FR-020, US2. Contagem a partir de "ms restantes" evita relógios diferentes.
- **Alternatives considered**: enviar o instante absoluto `lockedUntil` (exigiria relógios
  sincronizados entre aparelhos).

## Decisão 7 — Palavra de um jogador: papel, rodízio, sigilo

- **Decision**:
  - Fase `choosing` antes de `playing`. Primeira rodada com essa fonte: o host sorteia
    (`ctx.random`) entre os jogadores conectados. Seguintes: o próximo conectado na ordem da sala
    depois de `session.lastChooserId` (o último que **confirmou** uma
    palavra; data-model › SessãoDaForca.lastChooserId).
  - Quem escolhe envia `setWord {word, hint?}`; o host valida (contrato
    [forca-words.md](./contracts/forca-words.md)) e responde com a mensagem do primeiro problema.
  - Queda de quem escolhe **antes** de confirmar → o papel passa ao próximo conectado. Se ninguém
    mais estiver conectado (ou só sobrar 1 jogador conectado), a fase fica em `choosing` sem quem
    escolha e o host vê "Ninguém disponível para escolher" com "Usar palavra do banco" em destaque.
  - "Passar a vez de escolher" (host): próximo conectado. "Usar palavra do banco" (host): a rodada
    começa com o banco na categoria escolhida; o rodízio **não** avança (quem ia escolher continua na
    vez da próxima rodada com essa fonte).
  - A palavra digitada só aparece na visão do jogador que a escolheu (`role: 'chooser'`) e em
    nenhuma outra (host, outros jogadores). Ao fim, vai para todos.
  - **Tela compartilhada**: se quem escolhe é o host em "Jogar também", a área de jogo pode estar à
    vista de todos (em ≥ 1100 px de largura o `app.css` mostra `.host-pane` e `.host-play-pane` lado
    a lado; em tela menor, basta trocar de aba). Por isso, em **qualquer** aparelho, o cliente de quem
    escolhe: (a) mostra o campo `#forca-word` como `type="password"` com o botão "Mostrar" (ligado
    para ver; padrão oculto no aparelho do host e visível nos demais) e (b) mostra `.forca-secret`
    escondida ("Sua palavra: ••••") com o botão "Mostrar minha palavra", que revela por 5 s e esconde
    de novo. O dado continua só na visão de quem escolheu (FR-009); é proteção da tela, não do
    protocolo.
  - Mínimo de 2 jogadores **conectados** para ativar a fonte (FR-002): `setOptions` recusa
    ("Precisa de pelo menos 2 jogadores.") e a visão do host traz `canUsePlayerWord: false` com a
    dica.
  - Dica: opcional, `trim()`, até 30 caracteres, mesmos caracteres da palavra; sem dica, a visão
    mostra "Palavra de `<nome>`".
- **Rationale**: FR-002, FR-007–FR-009, US3, edge cases.

## Decisão 8 — Banco de palavras e sorteio sem repetir

- **Decision**:
  - `forca-palavras.js` exporta `CATEGORIES = [{ id, name, words: [...] }]` com 6 categorias
    (Animais, Frutas e comidas, Países, Objetos da casa, Profissões, Esportes e brincadeiras), pelo
    menos 30 palavras cada, escritas em maiúsculas com acentos, algumas com espaço ou hífen.
    Sem palavrões, ofensas, marcas, nomes de pessoas reais; sem duplicatas pela forma normalizada,
    nem dentro nem entre categorias.
  - Histórico em `ctx.session.used` (lista de chaves `"<categoria>:<índice>"`). Sorteio
    (`ctx.random`) entre as palavras da categoria (ou do banco inteiro, em "Qualquer categoria")
    ainda não usadas; esgotou → as chaves daquele conjunto saem do histórico e o sorteio recomeça,
    excluindo a palavra da rodada anterior.
  - A dica mostrada é o nome da categoria da palavra sorteada (também em "Qualquer categoria").
- **Rationale**: FR-004, FR-006, SC-005, SC-006. Chaves por índice evitam guardar a palavra
  em claro em `session` (não é enviada a ninguém, mas fica mais simples de depurar sem vazamento).
- **Alternatives considered**: lista embaralhada por categoria guardada na sessão (mesmo efeito,
  mas não se ajusta a "Qualquer categoria" misturada com categorias específicas).

## Decisão 9 — Cores: só tokens de tema (prepara para a 007)

- **Decision**: `public/games/forca/style.css` usa apenas variáveis já definidas em `app.css`
  (`--text`, `--muted`, `--card`, `--card-2`, `--line`, `--bg`, `--accent`, `--accent-ink`,
  `--highlight`, `--ok`, `--danger`, `--game-c`) e `currentColor` no SVG. Nenhum valor hexadecimal,
  `rgb()` ou nome de cor no CSS e no SVG gerado pelo cliente. `icon.svg` (arte de marca, cartão da
  central) é a única exceção, como as dos outros jogos (registrada pela 007, FR-020).
  - Teclas usadas: certa = fundo de sucesso + marca "✓" (ícone `check`); errada = fundo de perigo +
    marca "✕" (ícone `close`) e letra riscada; as duas ficam `disabled` (FR-021, "sem depender só da
    cor"). A letra da tecla é sempre `--text` (ou `--navy` sobre preenchimento claro), nunca `--ok`
    ou `--danger`: na 007 esses dois são **só preenchimento** e não têm contraste como texto no tema
    claro ([theme-tokens.md](../007-tema-claro-escuro/contracts/theme-tokens.md)). Sem a 007: fundo
    em `--ok`/`--danger` com letra e marca em `--navy` (contraste ≥ 4,5:1 nos dois). Com a 007:
    fundo `--ok-bg`/`--danger-bg`, letra `--text`, marca `--ok-text`/`--danger-text`, borda
    `--line-strong`.
  - Forca: trave em `--muted`, boneco em `--text` (contraste ≥ 3:1 contra `--card` nos dois temas,
    SC-008); lacunas: traço inferior em `--text`.
  - Cor do cartão na central: `color: 'sun'`. Na ordem de entrega da 003 o catálogo fica Bingo
    (`sun`), Jogo da Velha (`orange`), Quatro em Linha (`mint`, spec 009), Reversi (`cream`, spec 010)
    e a Forca na posição 4: ela não pode repetir a anterior (`cream`) nem a de cima na grade de 2
    colunas (`mint`, posição 2), e `sun` também deixa o Quiz (`mint`, spec 012) livre logo depois. A
    regra é a de `tests/catalog-meta.test.js` (vizinhos em sequência, na linha e na coluna); se a
    ordem real de registro for outra quando a Forca entrar, escolhe-se em T009 a cor da paleta que
    passa nesse teste.
- **Rationale**: FR-027; SC-008 vira verificável assim que a 007 trouxer o tema claro: a Forca
  herda os valores dos tokens sem ajuste.
- **Contraste antes da 007**: o E2E mede no tema atual (escuro). O tema claro é medido quando a 007
  estiver na `main`; se a Forca for entregue antes, essa parte do SC-008 fica registrada como
  pendência da validação da 007 (que já mede "os jogos existentes nos dois temas", 007 FR-024).

## Decisão 10 — Animações: CSS sob "reduzir movimento", adotando a 008 quando existir

- **Decision**: três movimentos curtos, só `transform`/`opacity`, dentro de
  `@media (prefers-reduced-motion: no-preference)`:
  - **revelar letra**: a lacuna gira/escala para a letra (≤ 250 ms), só nas letras novas desde a
    última pintura;
  - **desenhar parte**: a parte nova da forca aparece com opacidade/escala (≤ 250 ms);
  - **recusar**: tremido curto na tecla recusada (≤ 200 ms);
  - **comemorar**: mascote `comemorando` entra (≤ 400 ms) para quem venceu.
  
  Durações por variáveis com valor padrão (ex.: `var(--dur-game, 250ms)`), para adotar os tokens de
  duração e o seletor de "Reduzir animações" da 008 quando ela entrar, sem reescrever o jogo. **Com a
  008 entregue, ela prevalece**: a Forca troca os movimentos próprios pelos nomeados de
  `/js/motion.js` previstos para ela ([motion-api.md](../008-animacoes/contracts/motion-api.md) ›
  "Uso esperado": `revelar` nas letras, `recusar` no erro, `entrar` nas partes do desenho e
  `comemorar` para quem vence), com as durações e limites da 008 (ex.: `revelar` 300 ms), e a opção
  "Reduzir animações" do app também desliga tudo. Como no
  Jogo da Velha (`fresh` em `public/games/velha/client.js`), a primeira pintura, a reconexão e a
  volta do segundo plano **não** animam nada (008, FR-008). Nada anima com "reduzir movimento"; a
  informação (letra, parte, resultado) aparece igual, só sem movimento.
- **Perda da rodada**: a forca só fica completa; sem animação de enforcamento (spec, Assumptions).
- **Rationale**: FR-028, edge case "Reduzir movimento", e as regras da 008 (FR-003–FR-008) já
  respeitadas por construção.

## Decisão 11 — Layout: 320 px, paisagem baixa e "telão"

- **Decision**:
  - **Retrato (≥ 320 px)**: de cima para baixo — barra de status (vez/pontos/motivo) → linha com a
    forca (SVG ~96–120 px de altura) ao lado de dica e "Erros: N de 6" → palavra → teclado A–Z em
    grade de 6 colunas (teclas ≥ 44 px, 5 linhas ≈ 236 px), com o botão "Chutar a palavra" nas 4
    colunas livres da última linha (26 = 4 × 6 + 2), sem somar uma linha. Orçamento a 320×568
    (barra de cima de 69 px → 499 px úteis): status 28 + forca/dica 96 + palavra em 2 linhas 68 +
    teclado 236 + espaçamentos ≈ 470 px.
  - **Chute** em folha/modal próprio (`modal` de `/js/ui.js`), com campo de texto e confirmar; não
    ocupa a tela do teclado.
  - **Palavra**: cada trecho entre espaços é um grupo que não quebra; depois de um hífen o grupo pode
    quebrar (o hífen fica no fim da linha). Tamanho da letra pelo trecho mais longo (14 caracteres)
    para caber em 296 px úteis a 320 px.
  - **Paisagem baixa** (`orientation: landscape` e `max-height: 500px`): duas colunas — forca +
    palavra + status à esquerda, teclado (7 colunas, 4 linhas ≈ 188 px, "Chutar" nas 2 colunas
    livres da última) à direita, sem rolar (FR-025).
  - **Host ("telão")**: palavra em tamanho grande (`clamp()`), forca, letras usadas, vez ou pontos,
    placar da sessão e os controles (opções, começar/próxima rodada, cancelar, passar a vez de
    escolher, usar banco). Funciona dentro de `.host-pane`; no "Jogar também" o jogador aparece em
    `.host-play-pane` com o cliente normal (contrato de layout da 005).
- **Rationale**: FR-021, FR-022, FR-023, FR-025, SC-007; contrato
  [layout.md](../005-navegacao-etapas/contracts/layout.md) (sem `:has()`, tokens `--topbar-h`,
  `--bottombar-h`, `--ingame-chrome-h`).

## Decisão 12 — Acessibilidade e anúncios

- **Decision**: a palavra tem `role="img"` com `aria-label` gerado por `model.js` (ex.: "Palavra de 6
  letras: B, lacuna, N, lacuna, N, lacuna"; espaço → "espaço", hífen → "hífen"). Uma região
  `aria-live="polite"` anuncia cada palpite ("Ana: letra A, certa, 3 vezes"; "Beto: letra E,
  errada. Erros: 2 de 6"; "Caio chutou a palavra e errou: saiu da rodada") e o resultado. Teclas com
  `aria-label` "A, certa" / "E, errada" / "B". Motivo de teclado inativo em texto visível (FR-022).
- **Rationale**: FR-026, FR-021, FR-022.

## Decisão 13 — Encerrar jogo revela a palavra

- **Decision**: o "Encerrar jogo" do host já existe na central (`endGame`, com confirmação). No
  `dispose()` do plugin, se houver rodada em andamento com palavra definida, a Forca envia
  `ctx.toast('Jogo encerrado. A palavra era <PALAVRA>.')` para todos antes de a central limpar o jogo;
  nada conta no placar. Não há mudança na central.
- **Rationale**: US4 cenário 6 sem tocar no `hub.js` (`endGame` chama `dispose()` antes de
  `this.active = null`, e `sendTo` não depende do jogo ativo). Teste em `forca-plugin.test.js`.

## Decisão 14 — Sem computador; níveis não se aplicam

- **Decision**: a Forca não tem adversário computador nem níveis de dificuldade (003, FR-014; spec,
  "Fora de escopo"). A regra de taxa de vitória dos níveis (003, FR-010c) não se aplica e não há teste
  de IA. Um jogador sozinho joga contra a palavra (US1 cenário 11).

## Decisão 15 — Desempenho

- **Decision**: sem otimização especial. O estado é pequeno (≤ 24 caracteres, ≤ 26 letras usadas,
  pontos por jogador). `forca-load.test.js` repete o padrão de `tests/match-load.test.js`: 12
  jogadores com fluxos que serializam em JSON, um palpite → visões de host + 12 jogadores montadas e
  serializadas; meta < 1 s (SC-001), esperado ≪ 50 ms.

## Decisão 16 — Vibração e voz

- **Decision**: `haptic()` (`/js/platform.js`, 15 ms) ao enviar um palpite ou chute (spec,
  Assumptions › "Vibração"); vibração mais longa (`api.vibrate`) só para quem vence. A voz do host
  (`api.speak`) não é usada nesta etapa.
