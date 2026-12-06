# Research: Tema claro e escuro

Levantamento no código da 3.2.2 (`public/css/app.css`, `public/games/*/style.css`,
`public/games/bingo/client.js`, `public/*.html`, `public/js/*.js`, `public/core/api.js`,
`capacitor.config.json`, `android/app/src/main/res/values/`, `MainActivity.java`,
`@capacitor/android` 9.1 › `SystemBars`) e nas specs 003, 004, 005, 006 e 008.

Situação atual: o app é só escuro. `:root` em `app.css` define os tokens (`--bg`, `--card`, `--text`,
`--muted`, `--accent`, `--highlight`, `--tint-*`…) com valores escuros e `color-scheme: dark`; há
**54** linhas com cor literal em `app.css` (26 no próprio `:root`, 28 espalhadas pelas regras),
**35** em `bingo/style.css`, **11** em `velha/style.css` (quase todas fallbacks de `var()` e
`color-mix`) e **1** lista em `bingo/client.js` (confete) e **1** cor `hsl()` calculada em `public/js/ui.js`
(`avatar()`, matiz pelo hash do nome, fora da paleta).
As bolas do Bingo usam azul, vermelho, roxo e verde fora da paleta. `<meta name="theme-color">` é fixo
em marinho nas três páginas; no Android, `MainActivity` chama
`EdgeToEdge.enable(…, SystemBarStyle.dark(TRANSPARENT), …)`, `capacitor.config.json` fixa
`SystemBars.style = "DARK"` e `juntaai_background` (`#141B2D`) é a única cor de janela e de abertura.

## Decisão 1 — Tema como atributo na raiz + dois blocos de tokens

- **Decision**: o tema efetivo fica em `html[data-theme="light|dark"]` (e a preferência em
  `html[data-theme-pref="auto|light|dark"]`, útil para testes). `app.css` passa a ter:
  - `:root` com as **constantes de marca** (`--navy`, `--orange`, `--sun`, `--cream`, iguais nos dois
    temas) e os tokens que não dependem do tema (raio, alturas, fontes, QR);
  - `:root, :root[data-theme="dark"]` com os **tokens de papel** no escuro (os valores atuais,
    reorganizados) e `color-scheme: dark`;
  - `:root[data-theme="light"]` com os mesmos nomes no claro e `color-scheme: light`.
  Os dois blocos ficam entre os comentários `/* tema:início */` e `/* tema:fim */`, o único trecho em
  que cores literais são aceitas (Decisão 9).
- **Rationale**: as telas e os jogos já usam `var(--…)`; trocar o valor dos tokens troca o app inteiro
  sem tocar no layout (FR-023: mesmas dimensões nos dois temas). Seletor por atributo funciona em
  qualquer WebView do Android 8+ e não depende de `prefers-color-scheme` (que não atende a escolha
  manual). `color-scheme` por tema faz campos, seletores e barras de rolagem nativos acompanharem
  (FR-019).
- **Alternatives considered**: `@media (prefers-color-scheme)` (não atende Claro/Escuro manual);
  duas folhas de estilo trocadas por `<link>` (pisca e duplica regras); classe no `body` (o `body` não
  existe quando o script de início roda no `<head>`); `light-dark()` do CSS (WebViews antigas ignoram).

## Decisão 2 — Aplicar antes do primeiro quadro: script clássico no `<head>`

- **Decision**: novo `public/js/theme-boot.js`, **script clássico síncrono** (sem `type="module"`,
  sem `defer`) incluído no `<head>` de `index.html`, `host.html` e `play.html` **antes** do `<link>` de
  `app.css`. Ele lê a preferência (URL › `localStorage` › `sessionStorage` › `auto`), resolve o tema e
  grava, antes de qualquer pintura: `data-theme`, `data-theme-pref`, `style.colorScheme`,
  `style.backgroundColor` da raiz (para o fundo já estar certo enquanto `app.css` carrega) e o
  `content` de `<meta name="theme-color">`. Nunca lança (tudo em `try`), e com erro fica no claro.
- **Rationale**: FR-005/SC-001 (nenhum quadro no tema errado). Módulos ES são adiados por natureza e
  rodam depois da primeira pintura; só um script clássico no `<head>` bloqueia a pintura. Arquivo
  externo (e não `<script>` embutido) mantém o HTML limpo e testável; o custo é uma leitura local
  (assets do app ou host na rede local).
- **Alternatives considered**: script embutido no HTML (três cópias para manter em sincronia, sem
  teste); aplicar em `central.js`/`player.js` (rodam depois da pintura: o quadro errado aparece);
  esconder o `body` até o tema carregar (tela vazia e risco de ficar invisível se o JS falhar).

## Decisão 3 — Lógica pura em `theme.js`, espelhada e testada no `theme-boot.js`

- **Decision**: novo módulo `public/js/theme.js` com funções puras (`parsePreference`,
  `resolveTheme`, `preferenceFromUrl`, `readPreference`, `writePreference`) e o estado da página
  (`getPreference`, `getTheme`, `setPreference`, `onThemeChange`, `initTheme`). O `theme-boot.js`
  repete só o mínimo (ler, resolver, aplicar) e expõe o resultado em
  `window.__juntaaiTheme = { preference, theme }`, que `initTheme()` adota sem recalcular. O teste
  `tests/theme.test.js` roda o `theme-boot.js` em `node:vm` com `localStorage`, `matchMedia`,
  `location` e `document` falsos e compara, para toda a matriz (preferência × sistema × URL ×
  armazenamento indisponível), o resultado com `resolveTheme` do módulo.
- **Rationale**: constituição VI (lógica nova coberta por `node --test`, sem DOM); o teste de paridade
  impede que as duas cópias divirjam.
- **Alternatives considered**: um só arquivo carregado como clássico e como módulo (um arquivo
  clássico não pode `export`; gambiarras com `globalThis` deixam o módulo sem testes limpos).

## Decisão 4 — Preferência: `juntaai.theme`, padrão `auto`, sem rede

- **Decision**: chave local `juntaai.theme` ∈ `auto | light | dark` (constituição › Identidade: prefixo
  `juntaai.`). Ausente, inválida ou de versão futura → `auto`. Sem `localStorage` (modo privado, cota):
  tenta `sessionStorage`; sem nenhum, a escolha vale só na página aberta. Nunca vai em ação, `POST`,
  SSE ou `/api/room` (FR-004).
- **Rationale**: FR-002, FR-004 e os casos de borda da spec. `sessionStorage` faz a escolha manual
  sobreviver à navegação central → painel do host na mesma aba quando o `localStorage` falha.
- **Alternatives considered**: guardar no host junto do jogador (viola FR-004 e "cada aparelho tem o
  seu tema"); cookie (vai para a rede em toda requisição).

## Decisão 5 — Automático: sistema do aparelho, com dica nativa no app

- **Decision**: em `auto`, o tema é `dark` se o sistema pedir escuro, senão `light` (inclui "sem
  informação", FR-007). Fonte do sistema, em ordem: (1) `window.__juntaaiSystemDark` (booleano
  injetado pelo app Android antes de qualquer script da página, Decisão 7); (2)
  `matchMedia('(prefers-color-scheme: dark)').matches`. Mudanças com a página aberta chegam por
  `matchMedia(…).addEventListener('change')` (com `addListener` como reserva) e, no app, pelo evento
  `juntaai:systemtheme` disparado pelo nativo. As duas fontes são idempotentes: aplicar o mesmo tema
  duas vezes não faz nada.
- **Rationale**: no WebView do Android, `prefers-color-scheme` segue o tema da Activity (`DayNight`) e
  a Activity declara `uiMode` em `configChanges` (não é recriada ao trocar o modo do sistema); a
  atualização da media query nessa situação varia por versão do WebView. A dica e o evento nativos
  tornam o comportamento determinístico (SC-001, cenário 5 da US1: ≤ 1 s) sem depender disso; no
  navegador do jogador, a media query basta.
- **Alternatives considered**: só `matchMedia` (risco de não acompanhar no app); recriar a Activity no
  `uiMode` (derruba a sala do host, que roda no JavaScript da WebView).

## Decisão 6 — Escolha do app vai junto ao entrar numa sala de outro aparelho

- **Decision**: `playerUrl(base, { name, app, theme })` acrescenta `theme=auto|light|dark` com a
  preferência atual, inclusive `auto` (sem isso, quem volta ao Automático no app continuaria vendo
  na sala o Claro ou Escuro guardado antes naquela origem). O `theme-boot.js` lê o parâmetro
  (valores válidos), aplica e grava na
  origem da sala; `player.js` remove `theme` da barra de endereço junto com `app` e `name`. Sem o
  parâmetro (jogador que leu o QR no navegador), vale a preferência já guardada naquela origem ou
  `auto`.
- **Rationale**: o `localStorage` é separado por origem; sem isso, quem escolheu Escuro no app e entra
  na sala de outro celular (`http://<ip>:8080/`) cairia em Automático. Atende o caso de borda "hosts
  diferentes" sem sincronizar nada pela rede (a preferência continua só no aparelho: ela vai na URL
  local que o próprio aparelho abre).
- **Alternatives considered**: guardar no host (viola FR-004); aceitar a perda (incoerente para o
  usuário do app, que vê a central num tema e a sala no outro).

## Decisão 7 — Barras do sistema e abertura no Android

- **Decision**:
  1. **Recursos**: `juntaai_background` sai de `ic_launcher_background.xml` e passa para
     `values/colors.xml` (creme `#F4F1EA`) e `values-night/colors.xml` (marinho `#141B2D`).
     `ic_launcher_background` continua marinho (ícone inalterado).
  2. **Abertura** (`AppTheme.NoActionBarLaunch`): `windowSplashScreenBackground` continua
     `@color/juntaai_background` (agora segue o modo do sistema, FR-018); o item
     `android:background=@drawable/splash` (PNG marinho do modelo do Capacitor) deixa de ser usado e
     passa a `@color/juntaai_background`. Os PNGs `splash.png` ficam no repositório, sem referência.
  3. **Tema da Activity** (`AppTheme.NoActionBar`): sai `windowLightStatusBar=false` e as cores fixas
     de barra; `windowBackground` continua `@color/juntaai_background`.
  4. **Ícones das barras**: `MainActivity` passa a `EdgeToEdge.enable(this,
     SystemBarStyle.auto(TRANSPARENT, TRANSPARENT), SystemBarStyle.auto(TRANSPARENT, TRANSPARENT))`
     (abre seguindo o sistema) e `capacitor.config.json` › `SystemBars.style` passa de `"DARK"` a
     `"DEFAULT"`. Como as barras são transparentes (borda a borda), o fundo delas é o fundo da página;
     só a cor dos ícones precisa seguir o tema.
  5. **Ponte de tema**: novo plugin nativo `ThemeBridge` (`ThemeBridge.java`, registrado em
     `MainActivity` como o `LocalServerPlugin`). No `load()` (que roda **antes** do primeiro
     `loadUrl`, `Bridge` › `registerAllPlugins()` → `loadWebView()`):
     - pinta o fundo da WebView com `juntaai_background` (sem quadro branco antes da página);
     - registra com `WebViewCompat.addDocumentStartJavaScript` (regra de origem `*`) o script
       `window.__juntaaiSystemDark=<true|false>` e o renova a cada mudança de `uiMode`;
     - registra com `WebViewCompat.addWebMessageListener` o objeto `JuntaAiTheme` (regra `*`): a
       página envia `"light"` ou `"dark"` a cada tema aplicado, e o nativo chama
       `WindowInsetsControllerCompat.setAppearanceLightStatusBars/NavigationBars` (qualquer outro
       valor é ignorado);
     - em `handleOnConfigurationChanged`, se o modo noturno mudou, executa na página
       `dispatchEvent(new CustomEvent('juntaai:systemtheme',{detail:{dark}}))`; a página reaplica (se
       em Automático) e devolve o tema pelo `JuntaAiTheme`, o que corrige as barras depois do
       `SystemBars` do Capacitor reaplicar o estilo antigo.
     Cada recurso é usado só se `WebViewFeature.isFeatureSupported(…)`; sem suporte, as barras seguem
     o sistema (estado inicial) e a página usa `matchMedia`.
- **Rationale**: FR-017/FR-018 e US4. A página do jogador numa sala de outro aparelho é aberta na
  mesma WebView, mas em outra origem, **sem** a ponte do Capacitor (só `http://localhost` a recebe);
  `addWebMessageListener` funciona em qualquer origem, então o mesmo caminho atende a central, o
  painel do host e a sala remota. O que uma página qualquer da rede consegue fazer com esse objeto é
  só trocar a cor dos ícones das barras: risco aceitável e documentado. `androidx.webkit` já vai no APK
  (dependência `implementation` do `capacitor-android`); o app passa a declará-la para compilar.
- **Alternatives considered**: `SystemBars.setStyle` do Capacitor pelo JavaScript (não existe na sala
  remota); `server.allowNavigation: ["*"]` (expõe todos os plugins, inclusive o `LocalServer`, a
  qualquer página da rede); `addJavascriptInterface` (API antiga, exposta a todos os quadros, sem regra
  de origem); abertura seguindo a escolha manual (aparece antes de o app ler qualquer preferência;
  exigiria duplicar a preferência no nativo, e a spec aceita seguir o sistema).

## Decisão 8 — Paleta do tema claro e papéis do amarelo-sol

- **Decision**: valores do claro tirados da paleta e de tons derivados (tabela completa e contrastes
  em [contracts/theme-tokens.md](./contracts/theme-tokens.md)):
  - fundo creme `#F4F1EA`, fundo 2 `#EBE6DA`, cartão `#FFFCF5`, cartão 2 `#ECE6D9`, linha `#D9D1BF`,
    linha forte `#8A7F68`; texto marinho `#141B2D` (15,2:1), texto secundário `#4B5468` (6,7:1);
  - laranja `#FF6A3D` e amarelo-sol `#FFC24A` **só como preenchimento** com texto marinho (6,0:1 e
    10,7:1); quando precisam ser texto ou peça sobre fundo claro, usam os tons escuros derivados
    `--accent-text #B23A12` (5,3:1) e `--highlight-text #8A5A00` (5,3:1);
  - sucesso e perigo ganham tons de texto `#146B47` e `#B3261E` e fundos de aviso claros.
  O escuro mantém os valores atuais (FR-009) e ganha os mesmos papéis novos (`--accent-text` =
  laranja, `--highlight-text` = amarelo-sol…). O amarelo-sol passa a aparecer, nos dois temas, em:
  selo "Rede local · sem internet" (preenchimento sol, texto marinho), halo do mascote, anel de foco
  (sólido no escuro, como hoje; no claro o foco é marinho, porque sol sobre creme dá 1,4:1), "sua
  vez", jogo selecionado, vencedor, número marcado do Bingo e última bola.
  - **Faixa da marca**: o selo só existe no Início e o lobby do jogador não tem botão laranja nem
    destaque amarelo; para a SC-003 valer em toda tela sem inventar elementos, `.topbar`,
    `.screen-head` e `.central-hero` ganham uma linha decorativa de 4 px meio laranja, meio
    amarelo-sol (`::after`), igual nos dois temas.
- **Rationale**: FR-008 a FR-012, US2 e SC-003. Os pares texto/fundo foram medidos pela fórmula de
  luminância relativa da WCAG 2.x; o teste automático refaz a conta (Decisão 9).
- **Alternatives considered**: clarear o fundo do tema escuro (a spec mantém o marinho, FR-009); usar
  laranja como texto no claro (2,5:1, reprovado); cor de marca nova para texto (viola FR-008).

## Decisão 9 — Cores só nos tokens, verificado por `node --test`

- **Decision**: `tests/theme-tokens.test.js` lê os arquivos e falha se:
  1. houver cor literal (`#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb(`/`rgba(`/`hsl(`/`hsla(`, `color-mix(`
     com literal, `white`/`black` usados como valor de propriedade; `transparent`, `currentColor` e
     `inherit` são permitidos, `white-space` não é cor, e `color-mix(` só com `var()` dentro é
     permitido, como os 4 usos atuais de `app.css`) fora do trecho `tema:início…tema:fim` de
     `app.css`, em `public/games/*/style.css`, `public/games/*/client.js`, `public/js/*.js` (exceto
     `vendor/`), `public/*.html` e `public/core/games/*.js`;
  2. os blocos escuro e claro não tiverem exatamente o mesmo conjunto de nomes;
  3. algum par da tabela de contraste do contrato (texto/fundo, peça/casa, ícone/fundo) ficar abaixo
     do mínimo em qualquer tema;
  4. um fallback de `var(--x, <literal>)` aparecer fora dos tokens (os fallbacks atuais dos jogos
     somem: o token existe sempre).
  Exceções registradas (lista fixa no teste e no contrato): artes de marca (`public/icons/*.svg`,
  `public/games/*/icon.svg`, `android/…/res`), o QR (`qrSvg` em `public/core/api.js`, que usa o padrão
  preto no branco do gerador vendorizado), `public/js/theme-boot.js` e `public/js/theme.js` (cores de
  `theme-color` e de fundo inicial, que precisam existir antes do CSS) e `public/manifest.webmanifest`.
- **Rationale**: FR-020, SC-005 e US5; contraste dos tokens medido sem navegador, rápido e dentro do
  `npm test`; as capturas de ponta a ponta (Decisão 10) conferem o resultado na tela.
- **Alternatives considered**: lint de CSS de terceiros (dependência nova); só revisão manual (não
  impede regressão nos 11 jogos que virão).

## Decisão 10 — Ponta a ponta: suíte `tema` no `tests/e2e/layout.mjs`

- **Decision**: nova suíte `tema` (fora do `npm test`, como as da 005 e da 006), que para cada tema
  (preferência gravada antes da página e também via Automático com `emulateMedia({ colorScheme })`):
  - abre Início, Criar sala, Entrar (fases `searching`, `empty`, `found`), painel do host (lobby e
    convite), lobby do jogador, Bingo (cartela com marcados, última bola, BINGO!), Jogo da Velha
    (vez, vitória, espectador, várias mesas, contra o computador), leitor de QR simulado e os avisos
    (conexão perdida, sala encerrada, removido) em **320×640, 360×740 e 740×360**;
  - grava capturas `007-<tela>-<tema>-<vp>.png`;
  - mede o contraste de todo texto visível (cor do texto × primeiro fundo opaco dos ancestrais;
    ≥ 4,5:1, ou ≥ 3:1 para texto ≥ 24 px ou ≥ 18,66 px em negrito);
  - confere, sem rolar, ao menos um elemento com cor calculada igual ao marinho, ao laranja e ao
    amarelo-sol nas 5 telas da SC-003;
  - compara as caixas (`getBoundingClientRect`) dos elementos principais entre os temas (diferença
    ≤ 0,5 px, FR-023/SC-006) e reaproveita as garantias de estouro e alvos ≥ 44 px;
  - primeiro quadro: um `addInitScript` guarda `data-theme` e o fundo calculado no primeiro
    `requestAnimationFrame`; precisa ser igual ao tema final (SC-001);
  - troca ao vivo: digita no nome, troca o tema pela Aparência e confere que o texto, a conexão (sem
    novo `EventSource`) e a página (marcador em `window`) continuam; em Automático, muda
    `colorScheme` e espera `data-theme` mudar em ≤ 1 s;
  - QR: desenha `img.qr` num `canvas` na própria página e decodifica com `/js/vendor/jsqr.mjs`, nos
    dois temas (SC-007 no automático; a leitura entre aparelhos é manual).
- **Rationale**: FR-024, SC-001 a SC-007; mesma infraestrutura e mesmo app simulado já usados.
- **Alternatives considered**: comparação de pixels com capturas de referência (frágil a fontes e
  antialiasing).

## Decisão 11 — Controle "Aparência": ícone que abre uma janela com 3 opções

- **Decision**: novo módulo `public/js/appearance.js` com `appearanceButton()` (botão
  `.icon-btn#appearance`, ícone novo `theme` em `icons.js`, `aria-label="Aparência"`,
  `aria-haspopup="dialog"`, 48 px), `registerAppearanceSection()` (mesmo modelo da 008) e
  `openAppearance()` (usa `modal()` de `ui.js`): grupo `role="radiogroup"` com três botões
  `role="radio"` (Automático — "Segue o aparelho (agora: claro|escuro)", Claro, Escuro), cada um
  ≥ 48 px de altura; tocar aplica na hora e marca `aria-checked`; a janela fica aberta para a pessoa
  ver o resultado e fecha pelo X, Esc, voltar do Android ou toque fora. O radiogroup é a seção
  `tema` (ordem 10); `div.appearance-extra` recebe as seções de outras features (a `movimento` da
  008, ordem 20). Se a 008 chegar antes, ela já terá criado `appearance.js`, o botão e
  `prefs-boot.js`: esta feature só registra a seção `tema` no módulo existente (sem segundo botão) e
  acrescenta `theme-boot.js` ao lado do `prefs-boot.js` (dois scripts clássicos pequenos, sem
  dependência entre si). Onde fica: Início
  (canto do `.central-hero`, ao lado do selo), topo do painel do host (ao lado de "Voz") e topo da tela
  do jogador (antes de "Sair da sala").
- **Rationale**: FR-003 e SC-002 (2 toques: abrir e escolher); não cria terceira ação no Início
  (decisão da 006); reaproveita `modal()` (pilha, Esc, `backAction` com `modalOpen`).
- **Alternatives considered**: alternar com um toque no ícone (três estados num botão confundem e não
  mostram o Automático); tela de configurações separada (mais toques, mais navegação).

## Decisão 12 — Sem transição na troca de tema

- **Decision**: a troca é instantânea em qualquer caso. Nenhum `transition` em cores é acrescentado
  nesta feature; se a feature 008 quiser uma transição curta (≤ 200 ms, só sem "reduzir movimento"),
  ela a define no seu catálogo de movimentos.
- **Rationale**: FR-022 permite, mas não exige, a transição; transições globais de cor custam em
  telas com muitos elementos (cartela do Bingo, várias mesas) e conflitam com as animações da 008.
- **Alternatives considered**: `transition: background-color, color 150ms` global com classe
  temporária (ganho visual pequeno, risco de quadros mistos nas capturas).

## Decisão 13 — Bingo e confete com cores da paleta

- **Decision**: as cinco cores das letras (B I N G O) viram tokens `--ball-b … --ball-o` da paleta e
  derivados (azul-marinho claro `#5B6FA8`, laranja, amarelo-sol, menta, coral `#FF7A7A`); a letra e o
  número da bola passam a ser marinho sobre a face creme (antes: letra colorida sobre branco, que com o
  amarelo daria 1,6:1). O brilho branco da bola vira `--ball-shine`. A cartela usa os tokens de
  "papel" (`--paper*`), marcados usam `--mark-*` (preenchimento sol + sinal), e o confete troca a
  lista literal de `client.js` por classes `.c0…c4` com `--confetti-1…5`, na ordem já usada pela 008
  (sol, laranja, creme/marinho, menta) mais um azul. Se a 008 já tiver trocado o confete do Bingo
  pela celebração dela, só sobra conferir que nenhum literal ficou.
  O avatar dos jogadores (`ui.js`) troca o `hsl()` pelo mesmo hash em 6 classes `.av0…av5`
  (`--avatar-1…6`: sol, laranja, menta, coral, creme escuro e azul-marinho claro `#9AA8D6`, com
  inicial marinho ≥ 6:1).
- **Rationale**: FR-008 (só cores da paleta, inclusive bolas, confete e avatares), FR-013 (marcação
  com mais de uma pista) e FR-020; tokens de confete compatíveis com a 008.
- **Alternatives considered**: manter as cores clássicas como exceção (a spec só admite QR e artes de
  marca como exceção).

## Decisão 14 — Itens que não mudam

- **Decision**: `public/manifest.webmanifest` continua marinho (`theme_color`/`background_color`
  estáticos só afetam a abertura de um PWA instalado, fora do escopo); ícone, mascote, fontes,
  notificação do Android, regras de jogo, protocolo e `server/` ficam como estão (FR-025). O host não
  recebe nem envia nada sobre tema.
- **Rationale**: escopo da spec ("Fora de escopo" e Assumptions).

## Decisão 15 — Versão

- **Decision**: **3.3.0**, `versionCode` 16 (FR-026), assinada com a chave fixa. Se outra feature (por
  exemplo a 008) for publicada antes, esta sai com a próxima versão MINOR livre e o próximo
  `versionCode`, definidos no release; `tests/app-version.test.js` continua garantindo a coerência.
- **Rationale**: FR-026 e SC-008 (atualizar por cima da 3.2.2 sem perder `juntaai.name` e
  `juntaai.lastGame`; a chave nova `juntaai.theme` começa ausente = Automático).

## Decisão 16 — Licenças

- **Decision**: nenhum código de terceiros novo. A seção de terceiros do `LICENSE` ganha uma linha para
  as bibliotecas AndroidX usadas pelo app (appcompat, core-splashscreen, webkit; Apache 2.0, baixadas
  pelo Gradle), porque o app passa a referenciar `androidx.webkit` diretamente.
- **Rationale**: CLAUDE.md (registrar terceiros) e constituição IV (licença permissiva).
