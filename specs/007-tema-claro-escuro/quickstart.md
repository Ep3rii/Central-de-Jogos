# Quickstart: validar o tema claro e escuro (feature 007)

Referências: [spec](./spec.md), [tokens](./contracts/theme-tokens.md),
[Aparência](./contracts/appearance-ui.md), [Android](./contracts/native-theme.md),
[modelo de dados](./data-model.md).

## Automático

```bash
npm test
```

Esperado: todos passam, incluindo:

- `tests/theme.test.js`: `parsePreference` (válidos, vazio, lixo, valor futuro → `auto`);
  `resolveTheme` na tabela completa (inclui `systemDark = null` → claro); `preferenceFromUrl`
  (`?theme=dark`, `?theme=auto` aceito e gravado, inválido); leitura e escrita com `localStorage` que lança,
  com só `sessionStorage` e sem nenhum (nunca lança); **paridade**: `theme-boot.js` rodado em
  `node:vm` dá o mesmo `data-theme`, `data-theme-pref`, `colorScheme`, fundo e `theme-color` que
  `resolveTheme` para toda a matriz, inclusive com `window.__juntaaiSystemDark` e com erro forçado
  (cai em claro/Automático).
- `tests/theme-tokens.test.js`: zero cores literais fora das exceções registradas; mesmos nomes nos
  blocos escuro e claro; todos os pares da tabela de contraste acima do mínimo nos dois temas; fundo do
  `theme-boot.js` igual a `--bg` de cada tema; nenhum `var(--x, <literal>)`.
- `tests/theme-android.test.js`: `values-night/colors.xml` com `juntaai_background` marinho e
  `values/colors.xml` creme; abertura e janela usando `@color/juntaai_background`; sem
  `windowLightStatusBar` fixo; `SystemBars.style` = `DEFAULT`; `MainActivity` registra o `ThemeBridge`
  e usa `SystemBarStyle.auto`.
- `tests/api.test.js`: `playerUrl` com `theme: 'dark'` acrescenta o parâmetro; com `auto` não.
- `tests/app-version.test.js`: versões coerentes (3.3.0 / versionCode 16 ou os definidos no release).

E2E (fora do `npm test`, como na 005 e na 006):

```bash
node tests/e2e/layout.mjs --only tema
node tests/e2e/layout.mjs            # todas as suítes, garantias da 005/006 nos dois temas
```

Garantias novas da suíte `tema` (capturas `007-<tela>-<tema>-<vp>.png` em `tests/e2e/out/`):

- **1º quadro (SC-001)**: com `juntaai.theme` = `dark` e sistema claro (e o inverso), o
  `data-theme` e o fundo lidos no primeiro `requestAnimationFrame` já são os do tema final, em
  central, host e jogador; sem preferência, segue `colorScheme` emulado.
- **Troca ao vivo (SC-002)**: Início → Aparência → Escuro em 2 toques; o nome digitado continua, a
  página não recarrega (marcador em `window`) e a conexão SSE do jogador é a mesma; em Automático,
  mudar `colorScheme` troca `data-theme` em ≤ 1 s; em Claro/Escuro manual, não troca.
- **Três cores (SC-003)**: Início, Criar sala, Entrar, lobby do host e lobby do jogador mostram sem
  rolar marinho, laranja e amarelo-sol, nos dois temas (faixa da marca no cabeçalho de cada tela;
  as `img` do logotipo e do mascote não contam).
- **Contraste (SC-004)**: todo texto visível ≥ 4,5:1 (≥ 3:1 se grande) em todas as telas e jogos
  visitados (Bingo com marcados, última bola e BINGO!; Jogo da Velha com vez, vitória, espectador,
  várias mesas, fila do "quem ganha fica" e contra o computador; leitor de QR; avisos de conexão
  perdida, sala encerrada e removido).
- **Mesmo layout (SC-006)**: caixas dos elementos principais iguais entre os temas (≤ 0,5 px) em
  320×640, 360×740 e 740×360; sem estouro horizontal; alvos ≥ 44 px, inclusive o botão Aparência.
- **QR (SC-007, parte automática)**: `img.qr` decodificado com `jsqr` na própria página nos dois
  temas, com fundo branco.
- **Sala de outro aparelho**: abrir `/?app=1&theme=dark` aplica escuro, grava `juntaai.theme` na
  origem e limpa a URL.

## Manual — emulador Android

1. **Sistema claro, sem escolha** (instalação limpa): abertura creme com o ícone; app no tema claro;
   ícones das barras escuros.
2. **Sistema escuro, sem escolha**: abertura marinho; app escuro; ícones claros.
3. **Escolha manual diferente do sistema** (sistema escuro, escolha Claro): fechar e abrir; abertura
   marinho (segue o sistema) e o app entra direto no claro, sem quadro escuro dentro do app.
4. **Automático ao vivo**: com o app aberto (Início, painel com sala aberta e partida de Jogo da Velha
   em andamento), trocar o modo do sistema na barra rápida: app e barras acompanham em ≤ 1 s; a sala e
   a partida continuam.
5. **Sala de outro aparelho** (2 emuladores ou emulador + host Node): escolher Escuro no app, entrar na
   sala remota: a sala abre no escuro; trocar para Claro dentro da sala: as barras acompanham. Um
  jogador que entra na mesma sala só pelo navegador (QR pela câmera) começa em Automático.
6. **Android 8** (sem modo escuro do sistema): Automático = claro; Claro e Escuro funcionam; se o
   WebView não tiver os recursos do `androidx.webkit`, as barras ficam no padrão do sistema (aceito).
7. **Girar a tela com escolha manual** (sistema claro, escolha Escuro; e o inverso): girar o aparelho
   (retrato ↔ paisagem) no Início e na sala: os ícones das barras continuam legíveis (claros no
   escuro, escuros no claro), sem voltar ao modo do sistema. Repetir em Automático depois de trocar o
   modo do sistema com o app aberto.
8. **Reduzir movimento** ligado: a troca de tema é instantânea (como sempre nesta feature).

## Manual — 2 aparelhos reais (SC-007, SC-008, SC-009)

1. **Atualização**: com a 3.2.2 instalada, nome e último jogo salvos, instalar a 3.3.0 **por cima**:
   o Android atualiza; "Olá, <nome>" e o jogo lembrado continuam; o tema começa em Automático.
2. **Nos dois temas** (um aparelho no claro e outro no escuro, depois trocar): Início, criar e entrar
   numa sala, uma rodada de Bingo e uma partida de Jogo da Velha (com espectador e contra o computador).
   Conferir: amarelo-sol visível (selo, halo do mascote, sua vez, marcados, vencedor), X e O
   distinguíveis, cartela legível, avisos legíveis.
3. **QR**: no painel do host, nos dois temas, ler o QR com o leitor do app no outro aparelho e com a
   câmera do sistema — entra na primeira tentativa.
4. **Barras e abertura**: aprovar as barras do sistema e a abertura nos dois modos do sistema.
5. **Aprovação do dono**: o app "não parece mais sombrio" e as três cores aparecem — fecha o item
   restante da P16 (registrar em `PENDENCIAS.md`).
