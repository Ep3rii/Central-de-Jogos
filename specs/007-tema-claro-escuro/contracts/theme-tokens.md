# Contrato: tokens de cor do tema (3.3.0)

Fonte única das cores de todas as telas e de todos os jogos. Vale para a central, o painel do host,
a tela do jogador, o Bingo, o Jogo da Velha e para todo jogo novo (features 009 a 019). Ao implementar,
um resumo deste contrato entra em
[game-plugin.md](../../001-central-jogos-bingo/contracts/game-plugin.md) (seção "Cores e tema").

## Onde ficam

`public/css/app.css`, entre `/* tema:início */` e `/* tema:fim */`:

```css
:root { /* constantes de marca e tokens invariantes */ }
:root, :root[data-theme="dark"] { color-scheme: dark;  /* papéis no escuro */ }
:root[data-theme="light"]       { color-scheme: light; /* mesmos nomes no claro */ }
```

- `data-theme` é gravado em `<html>` pelo `theme-boot.js` antes da primeira pintura
  ([appearance-ui.md](./appearance-ui.md)).
- Os dois blocos de papel têm **exatamente** os mesmos nomes (teste automático).
- Fora desse trecho, nenhuma cor literal (ver "Regras" e "Exceções").
- Tokens que só **referenciam** outros (`--motion-glow: var(--highlight)` da 008, por exemplo) podem
  ficar fora dos blocos de tema: não têm literal e acompanham o tema sozinhos. Se a 008 chegar antes
  e tiver declarado `--confetti-1..4` no `:root`, esta feature os move para os dois blocos de tema
  com os mesmos nomes e a ordem acima (o 3º muda de valor no claro).

## Constantes de marca (iguais nos dois temas)

| Token | Valor | Uso permitido |
| --- | --- | --- |
| `--navy` | `#141B2D` | Preenchimento e texto escuro. |
| `--orange` | `#FF6A3D` | **Só preenchimento** (botão principal, faixa, corpo de peça) com texto `--accent-ink`. |
| `--sun` | `#FFC24A` | **Só preenchimento** (selo, halo, marcados, destaque) com texto `--highlight-ink`. |
| `--cream` | `#F4F1EA` | Preenchimento e texto claro. |

Texto ou peça na cor da marca sobre fundo do tema usa o token de papel correspondente
(`--accent-text`, `--highlight-text`), nunca a constante. O token antigo `--navy-2` (`#222B42`)
sai: seus usos passam a `--card` ou `--board`.

**Faixa da marca** (FR-010): `.topbar`, `.screen-head` e `.central-hero` ganham uma linha decorativa
de 4 px (`::after`, sem conteúdo nem foco) com `linear-gradient(90deg, var(--orange) 0 50%,
var(--sun) 50% 100%)`, igual nos dois temas. É decorativa (não carrega informação), então não entra
nos pares de contraste; garante laranja e amarelo-sol sem rolar em toda tela.

## Tokens de papel

Contraste medido pela luminância relativa da WCAG 2.x (o teste refaz a conta).

### Superfícies e texto

| Token | Escuro | Claro | Papel |
| --- | --- | --- | --- |
| `--bg` | `#141B2D` | `#F4F1EA` | Fundo da página (e de `theme-color`). |
| `--bg-2` | `#1A2236` | `#EBE6DA` | Faixas, casas vazias, campos. |
| `--card` | `#222B42` | `#FFFCF5` | Cartões e janelas. |
| `--card-2` | `#2C3653` | `#ECE6D9` | Botões secundários, chips. |
| `--line` | `#36405E` | `#D9D1BF` | Divisórias decorativas. |
| `--line-strong` | `#6F7A99` | `#8A7F68` | Bordas que precisam ser vistas (campos, bloco creme, bolas no claro): ≥ 3:1 com `--bg`. |
| `--text` | `#F4F1EA` | `#141B2D` | Texto principal. |
| `--muted` | `#A9B0C3` | `#4B5468` | Texto secundário. |
| `--topbar-bg` | `rgba(20,27,45,.9)` | `rgba(244,241,234,.92)` | Barras fixas translúcidas. |
| `--overlay` | `rgba(8,11,20,.72)` | `rgba(20,27,45,.45)` | Fundo de janelas modais. |
| `--shadow` | `0 10px 28px rgba(4,7,16,.4)` | `0 10px 28px rgba(20,27,45,.12)` | Sombra de cartões. |
| `--focus` | `#FFC24A` | `#141B2D` | Anel de foco (3 px), sólido como na 3.2.2 (sol sobre creme daria 1,4:1, por isso marinho no claro). |

### Ações e estados

| Token | Escuro | Claro | Papel |
| --- | --- | --- | --- |
| `--accent` | `#FF6A3D` | `#FF6A3D` | Fundo do botão principal. |
| `--accent-ink` | `#141B2D` | `#141B2D` | Texto sobre `--accent` (decisão da 004). |
| `--accent-text` | `#FF6A3D` | `#B23A12` | Laranja como texto, link ou ícone sobre `--bg`/`--card`. |
| `--highlight` | `#FFC24A` | `#FFC24A` | Preenchimento amarelo-sol (selo, sua vez, vencedor, marcado). |
| `--highlight-ink` | `#141B2D` | `#141B2D` | Texto sobre `--highlight`. |
| `--highlight-text` | `#FFC24A` | `#8A5A00` | Amarelo-sol como texto, borda ou peça sobre `--bg`/`--card`. |
| `--highlight-soft` | `rgba(255,194,74,.16)` | `rgba(255,194,74,.32)` | Fundo suave de destaque. |
| `--halo-fill` | `rgba(255,194,74,.22)` | `rgba(255,194,74,.55)` | Disco atrás do mascote. |
| `--halo-ring` | `rgba(255,194,74,.55)` | `#FFC24A` | Anel do halo. |
| `--ok` / `--ok-text` | `#3CCF91` / `#3CCF91` | `#3CCF91` / `#146B47` | Sucesso: preenchimento / texto. |
| `--danger` / `--danger-text` | `#FF7A7A` / `#FF7A7A` | `#FF7A7A` / `#B3261E` | Perigo: preenchimento / texto. |
| `--ok-bg` / `--danger-bg` | `#11473A` / `#5A1F2A` | `#D7F5E7` / `#FBE0E0` | Fundo dos avisos (texto `--text`). |
| `--disabled-bg` / `--disabled-ink` | `#2C3653` / `#A9B0C3` | `#E4DED1` / `#4B5468` | Botão principal inativo (006). |

### Cores de bloco por jogo (006)

| Token | Escuro | Claro |
| --- | --- | --- |
| `--tint-sun` / `--tint-sun-soft` | `#FFC24A` / `rgba(255,194,74,.16)` | `#FFC24A` / `rgba(255,194,74,.32)` |
| `--tint-orange` / `--tint-orange-soft` | `#FF6A3D` / `rgba(255,106,61,.16)` | `#FF6A3D` / `rgba(255,106,61,.2)` |
| `--tint-cream` / `--tint-cream-soft` | `#F4F1EA` / `rgba(244,241,234,.12)` | `#E6DDCA` / `rgba(138,127,104,.14)` |
| `--tint-mint` / `--tint-mint-soft` | `#3CCF91` / `rgba(60,207,145,.16)` | `#3CCF91` / `rgba(60,207,145,.22)` |
| `--tint-edge` | `transparent` | `#8A7F68` |

No claro, todo bloco colorido recebe borda `--tint-edge` (o creme se distingue do fundo creme,
FR-016); o selecionado continua com anel + selo de confirmação + texto acessível (006).

### Tabuleiros, peças e lados

| Token | Escuro | Claro | Papel |
| --- | --- | --- | --- |
| `--board` | `#222B42` | `#EBE6DA` | Moldura/fundo do tabuleiro. |
| `--board-cell` | `#1A2236` | `#FFFCF5` | Casa comum. |
| `--board-cell-alt` | `#6F7A99` | `#6F7A99` | Casa alternada (xadrez, damas): ≥ 3:1 com `--piece-light` e `--piece-dark`. |
| `--board-line` | `#36405E` | `#D9D1BF` | Linhas da grade. |
| `--board-win` | `#4C453A` | `#FFE6B0` | Casa da linha vencedora (com borda `--highlight-text`). |
| `--piece-a` | `#FF6A3D` | `#B23A12` | 1º lado de jogos de 2 lados por símbolo (X). |
| `--piece-b` | `#FFC24A` | `#8A5A00` | 2º lado (O). |
| `--piece-light` / `--piece-light-edge` | `#F4F1EA` / `#141B2D` | `#FFFCF5` / `#141B2D` | Peça "branca": sempre clara, com borda escura. |
| `--piece-dark` / `--piece-dark-edge` | `#141B2D` / `#F4F1EA` | `#141B2D` / `#8A7F68` | Peça "preta": sempre escura, com borda clara. |
| `--side-1` … `--side-4` | `#FF6A3D`, `#FFC24A`, `#3CCF91`, `#5B6FA8` | iguais | Lados coloridos (laranja, amarelo, verde, azul), com borda `--side-edge`. |
| `--side-edge` | `#F4F1EA` | `#141B2D` | Borda de peças de lado colorido. |

Regra dos lados (FR-014): o nome do lado não muda com o tema ("brancas" claras, "pretas" escuras,
"amarelo" amarelo…). Cada peça é distinguível da casa por preenchimento **ou** borda (≥ 3:1) e, nos
jogos por símbolo, também pela forma.

### Bingo, cartela e celebração

| Token | Escuro | Claro | Papel |
| --- | --- | --- | --- |
| `--ball-b` … `--ball-o` | `#5B6FA8`, `#FF6A3D`, `#FFC24A`, `#3CCF91`, `#FF7A7A` | iguais | Corpo das bolas B, I, N, G, O. |
| `--ball-face` / `--ball-ink` | `#FFFCF5` / `#141B2D` | iguais | Face e texto (letra e número) da bola. |
| `--ball-edge` | `transparent` | `#8A7F68` | Borda da bola no claro. |
| `--paper` / `--paper-cell` / `--paper-line` / `--paper-ink` | `#F4F1EA` / `#FFFCF5` / `#E6E0D3` / `#141B2D` | `#FFFCF5` / `#FFFCF5` / `#D9D1BF` / `#141B2D` | Cartela (e cartão de convite). |
| `--mark-bg` / `--mark-ink` / `--mark-edge` | `#FFC24A` / `#141B2D` / `#8A5A00` | iguais | Número marcado: preenchimento sol + sinal + borda. |
| `--confetti-1` … `--confetti-5` | `#FFC24A`, `#FF6A3D`, `#F4F1EA`, `#3CCF91`, `#5B6FA8` | `#FFC24A`, `#FF6A3D`, `#141B2D`, `#3CCF91`, `#5B6FA8` | Confete e brilhos. Os quatro primeiros têm a ordem e o papel da 008 (sol, laranja, creme/contraste, menta); no claro o 3º vira marinho, porque creme some sobre o fundo creme. O 5º é extra desta feature. |
| `--ball-shine` | `rgba(255,255,255,.55)` | `rgba(255,255,255,.55)` | Brilho decorativo da bola (gradiente). |
| `--avatar-1` … `--avatar-6` / `--avatar-ink` | `#FFC24A`, `#FF6A3D`, `#3CCF91`, `#FF7A7A`, `#E6DDCA`, `#9AA8D6` / `#141B2D` | iguais | Fundo do avatar (inicial do jogador), escolhido pelo mesmo hash do nome de hoje (`hash % 6`, classes `.av0` … `.av5`); inicial marinho. Substitui o `hsl()` literal de `public/js/ui.js`. |

### Invariantes (fora dos blocos de tema)

| Token | Valor | Papel |
| --- | --- | --- |
| `--qr-bg` / `--qr-ink` | `#FFFFFF` / `#000000` | QR sempre escuro sobre claro, com margem clara (FR-015). |
| `--scanner-bg` | `#000000` | Fundo do leitor de câmera (o vídeo ocupa a tela). |

## Pares de contraste verificados (`tests/theme-tokens.test.js`)

| Frente | Fundo | Mínimo | Escuro | Claro |
| --- | --- | --- | --- | --- |
| `--text` | `--bg` | 4,5 | 15,2 | 15,2 |
| `--text` | `--card` | 4,5 | 12,5 | 16,7 |
| `--muted` | `--bg` | 4,5 | 7,9 | 6,7 |
| `--muted` | `--card-2` | 4,5 | 5,5 | 6,1 |
| `--accent-ink` | `--accent` | 4,5 | 6,0 | 6,0 |
| `--highlight-ink` | `--highlight` | 4,5 | 10,7 | 10,7 |
| `--accent-text` | `--bg` / `--card` | 4,5 | 6,0 / 5,0 | 5,3 / 5,8 |
| `--highlight-text` | `--bg` / `--card` | 4,5 | 10,7 / 8,8 | 5,3 / 5,8 |
| `--ok-text` | `--bg` | 4,5 | 8,6 | 5,8 |
| `--danger-text` | `--card` | 4,5 | 5,6 | 6,4 |
| `--text` | `--ok-bg` / `--danger-bg` | 4,5 | 9,4 / 11,2 | 14,8 / 13,8 |
| `--disabled-ink` | `--disabled-bg` | 4,5 | 5,5 | 5,7 |
| `--line-strong` | `--bg` | 3 | 4,0 | 3,5 |
| `--piece-a` / `--piece-b` | `--board-cell` | 3 | 5,6 / 9,9 | 5,8 / 5,8 |
| `--piece-a` / `--piece-b` | `--board-win` | 3 | 3,3 / 5,9 | 4,9 / 4,9 |
| `--piece-light` / `--piece-dark` | `--board-cell-alt` | 3 | 3,8 / 4,0 | 4,2 / 4,0 |
| `--ball-ink` | `--ball-face` | 4,5 | 16,7 | 16,7 |
| `--mark-ink` | `--mark-bg` | 4,5 | 10,7 | 10,7 |
| `--paper-ink` | `--paper` | 4,5 | 15,2 | 16,7 |
| `--highlight-ink` | `--highlight` (selo) | 4,5 | 10,7 | 10,7 |
| `--focus` | `--bg` | 3 | 10,7 | 15,2 |
| `--avatar-ink` | `--avatar-1` … `--avatar-6` | 4,5 | 10,7 / 6,0 / 8,6 / 6,8 / 12,7 / 7,3 | iguais |

Valores com `rgba` não entram na tabela (dependem do fundo); o E2E mede o resultado na tela.

## Regras

1. Telas e jogos usam **só** `var(--token)`; sem fallback literal (`var(--sun, #ffc24a)` → `var(--sun)`).
2. Laranja e amarelo-sol como texto, ícone ou peça sobre fundo do tema: `--accent-text`,
   `--highlight-text`, `--piece-a`, `--piece-b`. Como fundo: `--accent`/`--highlight` com o `-ink`.
3. Estado importante (selecionado, sua vez, marcado, última bola, vencedor, desconectado) tem pelo
   menos uma pista além da cor: ícone, sinal, texto, borda ou forma (FR-013).
4. Um jogo que precise de uma cor sem token **propõe o token neste contrato** (com valor nos dois temas
   e par de contraste) em vez de criá-la no próprio CSS.
5. Jogo que desenha em `canvas` lê os tokens com
   `getComputedStyle(document.documentElement).getPropertyValue('--token')` e redesenha no evento
   `juntaai:themechange` ([appearance-ui.md](./appearance-ui.md)).
6. Nenhum `transition` de cor global; animações seguem a feature 008 e usam estes tokens.

## Exceções registradas (cores literais permitidas)

| Onde | Por quê |
| --- | --- |
| `public/css/app.css` entre `tema:início` e `tema:fim` | É a lista central. |
| `public/js/theme-boot.js`, `public/js/theme.js` | Fundo inicial e `theme-color` antes do CSS carregar (os mesmos valores de `--bg`; o teste confere a igualdade). |
| `public/core/api.js` (`qrSvg`) e `public/core/vendor/qrcode.mjs` | QR preto no branco do gerador. |
| `public/icons/*.svg`, `public/games/*/icon.svg` | Artes de marca (mascote, ícone, arte de jogo). |
| `public/*.html` › `<meta name="theme-color" content>` | Valor inicial antes do `theme-boot.js` (igual a `--bg` escuro; o teste confere). |
| `public/manifest.webmanifest` | Estático (PWA), fora do escopo. |
| `android/app/src/main/res/**` | Recursos nativos (`juntaai_background` creme/marinho, ícone). |
