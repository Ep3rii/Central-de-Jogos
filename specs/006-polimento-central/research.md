# Research: Polimento de UI/UX da central

Levantamento no código da 3.2.1 (`public/js/central*.js`, `public/js/icons.js`, `public/css/app.css`,
`public/core/games/`, `AndroidManifest.xml`) e na [análise crítica](../005-navegacao-etapas/analise_critica.md).

## Decisão 1 — Jogo pré-selecionado: último criado, gravado ao confirmar

- **Decision**: nova chave local `juntaai.lastGame` (id do jogo). `initialGame(games, lastId)` passa
  a devolver o jogo lembrado se ainda existir no catálogo, senão o primeiro; nunca `null` com catálogo
  não vazio. A gravação acontece só no confirmar de Criar sala, logo antes de ir para o painel do host.
- **Rationale**: FR-001/FR-002; tocar na grade só para olhar não muda a preferência. Mesma família de
  chave de `juntaai.name` (constituição › Identidade: chaves novas com o prefixo `juntaai.`).
- **Alternatives considered**: lembrar o último jogo *jogado* (exigiria o host gravar ao fim da
  partida, com mais pontos de falha); sempre o primeiro (decisão do dono foi o último criado).

## Decisão 2 — Metadados novos e opcionais no plugin de jogo

- **Decision**: o `meta` do plugin ganha três campos opcionais, repassados por `catalog()`:
  `playersLabel` (texto da faixa de jogadores), `shortDescription` (até ~90 caracteres, 1 frase,
  pensada para 2 linhas a 320 px) e `color` (chave da paleta: `sun`, `orange`, `cream`, `mint`). Sem
  eles, a central cai no comportamento atual (`playersText(min,max)`, `description`) e numa cor por
  posição. Textos: Bingo — "Para quantos quiserem" / "75 bolas: o host sorteia e cada um marca a
  cartela no celular."; Jogo da Velha — "Em duplas por mesa ou contra o computador" / "O clássico 3×3,
  com várias mesas ao mesmo tempo."
- **Rationale**: constituição III (jogos como plugins): cada jogo descreve a si mesmo, a central só
  lê. `minPlayers` continua 1 no Jogo da Velha (dá para jogar contra o computador) — o problema era só
  o texto. `description` completa continua para leitores de tela (`aria-describedby`) e para o título.
- **Alternatives considered**: tabela de textos na central (acopla a central a cada jogo); cortar a
  descrição com `line-clamp` (é exatamente o "corte no meio da frase" que a análise critica).

## Decisão 3 — Cor por jogo como destaque do cartão, sem repetir vizinhos

- **Decision**: a arte do jogo (`icon.svg`) fica como está (já tem fundo próprio). A cor entra como
  faixa/anel do cartão e fundo suave do bloco: tokens `--tint-sun`, `--tint-orange`, `--tint-cream`,
  `--tint-mint` (cores da paleta da feature 004; `mint` = `--ok`) e versões suaves em rgba pré-calculado
  (sem `color-mix`, que WebViews antigas ignoram). Cor do jogo = `meta.color` ou, sem ela, ciclo de 4
  pela posição. Função pura `gameColor(game, index)` em `central-nav.js`; teste garante que, numa grade
  de 2 colunas com 12 jogos, nenhum vizinho (lado ou acima) repete cor.
- **Rationale**: FR-006 e SC sem cores novas de marca; com ciclo ≥ 3, vizinhos horizontais (i±1) e
  verticais (i±2) nunca coincidem.
- **Alternatives considered**: repintar o fundo das artes (mexe em arte de cada jogo e não escala);
  `hsl` gerado por id (foge da paleta).

## Decisão 4 — Selecionado com três pistas; inativo neutro legível

- **Decision**: selecionado = anel de 3 px na cor do jogo + selo de confirmação (já existe
  `.app-game-check`) + `aria-pressed="true"` e texto "selecionado" no nome acessível. Botão principal
  inativo: fundo `--card-2`, texto `--muted` (contraste medido ≥ 4,5:1, alvo do E2E), sem opacidade
  reduzida e sem o laranja apagado; dica curta ao lado (`.action-hint`).
- **Rationale**: FR-007/FR-008, SC-005; o "marrom-ferrugem" vinha de `opacity` sobre o laranja.

## Decisão 5 — Entrar: fases da tela derivadas de uma função pura

- **Decision**: `joinPhase({ native, count, error, elapsedMs })` em `central-nav.js` →
  `'browser' | 'searching' | 'empty' | 'found'`. `empty` quando não há salas e (`elapsedMs ≥ 10000`
  ou há erro). `central-join.js` mede o tempo desde o último `restart()` (zera em enter/resume/"Procurar
  de novo") e reavalia a cada segundo enquanto `searching`. Layout por fase:
  - `searching`: radar + mascote "procurando" em destaque; QR como ação secundária;
  - `empty`: mascote parado, ajuda com as causas comuns e ações "Procurar de novo"; **Ler QR code** vira
    a ação principal (botão laranja na barra de baixo);
  - `found`: lista de salas em destaque; QR secundário;
  - `browser`: como na 3.2.1 (QR e endereço da sala servida, "Entrar nesta sala").
  O endereço digitado vai para um `<details>` "Outras formas de entrar" (fechado por padrão; abre
  sozinho quando há erro de endereço). Uma tela, sem os três cartões empilhados.
- **Rationale**: FR-009–FR-012, SC-003, SC-006; testável com `node --test` (constituição VI).
- **Alternatives considered**: trocar o destaque assim que a lista esvazia (pisca quando uma sala
  some e volta numa atualização de 8 s).

## Decisão 6 — Radar e animações só em CSS, com "reduzir movimento"

- **Decision**: radar = três anéis concêntricos animados com `transform: scale` e `opacity`
  (compositor, sem repintar layout) + mascote "procurando" no centro; balanço suave do mascote em
  espera; pulo curto na vitória. Tudo dentro de `@media (prefers-reduced-motion: no-preference)` — sem
  a preferência, nada se move. Paisagem baixa: radar limitado pela altura (≤ 28% da tela).
- **Rationale**: FR-016; baixo custo de bateria; sem biblioteca.

## Decisão 7 — Vibração: `navigator.vibrate` + permissão `VIBRATE`

- **Decision**: helper `haptic()` em `platform.js`: `navigator.vibrate?.(15)` dentro de `try`, chamado
  no `click` das ações principais (Criar sala, Entrar na sala, confirmar criação, Ler QR code, entrar
  numa sala da lista). `<uses-permission android:name="android.permission.VIBRATE" />` no manifesto.
- **Rationale**: a WebView do Android só repassa `navigator.vibrate` ao vibrador quando o app tem
  `VIBRATE` (sem ela, ignora em silêncio); é permissão "normal" (sem pergunta ao usuário). Sem plugin
  novo (constituição IV). No navegador sem suporte, `vibrate` não existe e nada acontece.
- **Alternatives considered**: plugin `@capacitor/haptics` (dependência nova); método nativo no
  `LocalServerPlugin` (código Java a mais para algo que a WebView já faz).

## Decisão 8 — Mascote: três poses SVG próprias, mesmo desenho base

- **Decision**: `public/icons/mascote-procurando.svg` (lupa + arcos de radar), `mascote-esperando.svg`
  (olhos para o lado + ampulheta pequena) e `mascote-comemorando.svg` (braços para cima + confete nas
  cores da paleta), derivados de `mascote.svg` (mesmo viewBox, traços e cores). `mascot(cls, pose)` em
  `icons.js` escolhe o arquivo. Uso: busca (procurando); host sem jogadores, jogador aguardando,
  "Jogar também" aguardando (esperando); vitória do próprio jogador no Bingo e no Jogo da Velha e o
  anúncio do vencedor no host (comemorando). Arte nova registrada como própria (sem terceiros; LICENSE
  inalterada).
- **Rationale**: FR-015, constituição V. Aprovação do dono pelas capturas (SC-008).

## Decisão 9 — Início: ações embaixo, selo e mascote em cima

- **Decision**: a visão Início vira uma coluna com altura da tela (`min-height` = viewport − topo):
  em cima, selo "Rede local · sem internet" (ícone `network`) + mascote (maior) + saudação; embaixo
  (`margin-top: auto`), os dois botões. Títulos ~20% menores. Paisagem baixa mantém as 2 colunas da 005
  (botões à direita, já visíveis). Placeholder do nome: "Como a galera te chama?".
- **Rationale**: FR-013/FR-014, SC-004.

## Decisão 10 — Verificação

- **Decision**: `node --test` para `initialGame` (lembrado/removido/sem histórico), `gameColor`
  (vizinhos com 12 jogos), `joinPhase` (todas as combinações) e os metadados do catálogo (campos
  opcionais válidos, `shortDescription` ≤ 90 caracteres e terminando em ponto, cor da paleta). E2E
  (`tests/e2e/layout.mjs`) ganha: posição dos botões e vazio contínuo no Início (SC-004), contraste do
  botão inativo (SC-005), descrição em ≤ 2 linhas sem reticências a 320/360/412 (SC-002), fases de
  Entrar com o app simulado (radar → QR principal em ≤ 12 s; lista em destaque) e no máximo 1 ação
  principal (SC-006), "reduzir movimento" sem animação; capturas das poses. Depois emulador, 2
  aparelhos reais e a atualização por cima da 3.2.1 (SC-007).
