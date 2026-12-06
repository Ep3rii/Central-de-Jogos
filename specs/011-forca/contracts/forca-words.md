# Contrato: palavras, normalização e banco do Jogo da Forca

Funções puras em `public/core/games/forca-regras.js` (sem `ctx`, sem DOM, rodam no Node e na
WebView). Banco em `public/core/games/forca-palavras.js`. Requisitos: FR-004–FR-008, FR-010–FR-013.

## Alfabeto

| Conjunto | Caracteres |
| --- | --- |
| Letras simples | `A`–`Z` |
| Variantes aceitas | `Á À Â Ã` → A · `É Ê` → E · `Í` → I · `Ó Ô Õ` → O · `Ú Ü` → U · `Ç` → C |
| Separadores | espaço `' '` e hífen `'-'` |

Qualquer outro caractere (dígitos, outros acentos como `È`/`Ñ`, apóstrofo, pontuação, emoji) é
recusado numa palavra, numa dica ou num palpite de letra. Minúsculas das mesmas letras são aceitas
na entrada e convertidas para maiúsculas.

Toda entrada de texto (palavra, dica, letra, chute) passa primeiro por `normalize('NFC')`: alguns
teclados enviam a letra acentuada como letra + acento combinante, e sem isso "é" seria recusado.

## Funções

```js
/** Letra base de um caractere: 'Ã' → 'A', 'Ç' → 'C', '-' → null. */
export function baseOf(ch) {}

/** Forma de comparação: sem acentos/cedilha, maiúsculas, sem espaços e hífens. 'pé-de-moleque' → 'PEDEMOLEQUE'. */
export function normalizeForCompare(text) {}

/**
 * Valida uma palavra (banco ou digitada). Recebe o texto como veio; faz normalize('NFC'), trim() e toUpperCase().
 * @returns {{ ok: true, word: string } | { ok: false, error: string }}
 */
export function validateWord(text) {}

/** Valida a dica opcional. '' ou ausente → { ok: true, hint: null }. */
export function validateHint(text) {}

/** [{ ch, base, sep }] para uma palavra já validada. */
export function buildChars(word) {}

/** Normaliza o palpite de letra: 'a' → 'A', 'ã' → 'A', 'ç' → 'C'; fora do alfabeto ('ñ', 'è', '1', '', 'ab') → null. */
export function letterOf(input) {}
```

## Regras de `validateWord` (FR-005), na ordem, com a mensagem do primeiro problema

| # | Regra | Mensagem |
| --- | --- | --- |
| 1 | Não vazia depois do `trim()` | "Digite uma palavra." |
| 2 | Só caracteres do alfabeto acima | "Use só letras, espaço e hífen." |
| 3 | Total de 3 a 24 caracteres | "Use de 3 a 24 caracteres." |
| 4 | Pelo menos 3 letras | "A palavra precisa de pelo menos 3 letras." |
| 5 | Não começa nem termina com espaço ou hífen | "Não comece nem termine com espaço ou hífen." |
| 6 | Sem dois separadores seguidos (`'  '`, `'--'`, `' -'`, `'- '`) | "Não repita espaço ou hífen em sequência." |
| 7 | Cada trecho entre espaços com até 14 caracteres | "Cada palavra pode ter até 14 letras." |

Resultado: maiúsculas com acentos, espaços e hífens preservados (`'pé-de-moleque'` →
`'PÉ-DE-MOLEQUE'`, FR-008).

## Regras de `validateHint` (FR-007)

- `trim()`; vazia → sem dica (a visão mostra "Palavra de `<nome>`").
- Até 30 caracteres → senão "A dica pode ter até 30 caracteres."
- Mesmo alfabeto da palavra (letras, espaço, hífen), maiúsculas e minúsculas aceitas e mantidas
  como digitadas → senão "Use só letras, espaço e hífen na dica."

## Palpites

- **Letra** (`letterOf`): exatamente 1 caractere após `normalize('NFC')` e `trim()`, e esse caractere
  (em maiúscula) pertence ao alfabeto acima; o resultado é a base `A–Z`. Ter base em `A–Z` não basta
  (`'ñ'` → `null`). Revela todos os caracteres com essa base (`'A'` em `AÇÃO` revela `A` e `Ã`; `'C'`
  revela `Ç`).
- **Chute** (`normalizeForCompare`): certo quando a forma normalizada do chute é igual à da palavra
  (`'acao'`, `'Ação'`, `'A ÇÃO'` acertam `AÇÃO`; `'beija flor'` acerta `BEIJA-FLOR`).

## Banco (`forca-palavras.js`)

```js
export const CATEGORIES = [
  { id: 'animais', name: 'Animais', words: ['GATO', 'BEIJA-FLOR', /* … ≥ 30 */] },
  { id: 'frutas-comidas', name: 'Frutas e comidas', words: [/* … */] },
  { id: 'paises', name: 'Países', words: [/* … */] },
  { id: 'casa', name: 'Objetos da casa', words: [/* … */] },
  { id: 'profissoes', name: 'Profissões', words: [/* … */] },
  { id: 'esportes', name: 'Esportes e brincadeiras', words: [/* … */] },
];
```

Verificado por `tests/forca-palavras.test.js` (SC-005):

- ≥ 6 categorias, ids únicos em `[a-z-]`, nomes não vazios;
- ≥ 30 palavras por categoria;
- toda palavra passa em `validateWord` e já está na forma devolvida por ele (maiúsculas);
- nenhuma duplicata por `normalizeForCompare` no banco inteiro;
- pelo menos uma palavra com espaço e uma com hífen no banco (para exercitar US1 cenário 3);
- lista de termos proibidos do próprio teste (palavrões e ofensas comuns, escrita pelo projeto) não
  aparece em nenhuma palavra normalizada.

Conteúdo: palavras comuns do português do Brasil, escritas pelo projeto, sem marcas comerciais, nomes
de pessoas reais, personagens ou termos ofensivos (constituição, princípio V). Nomes de países são
nomes geográficos comuns. O dono revisa e aprova a lista antes da entrega (SC-005).

## Sorteio sem repetir (FR-006, SC-006)

```js
/**
 * @param {object[]} categories   CATEGORIES
 * @param {string} category       'all' ou id
 * @param {string[]} used         chaves "<cat>:<i>" já sorteadas (mutado: recebe a nova chave;
 *                                 perde as chaves do conjunto quando ele esgota)
 * @param {string|null} lastKey   chave da rodada anterior (não repete logo depois de esgotar)
 * @param {() => number} random   ctx.random
 * @returns {{ key, word, categoryId, categoryName }}
 */
export function drawWord(categories, category, used, lastKey, random) {}
```

- Candidatas = palavras do conjunto (categoria ou banco todo) cujas chaves não estão em `used`.
- Sem candidatas → remove de `used` as chaves do conjunto e recomeça, excluindo `lastKey`.
- Teste: 30 sorteios seguidos numa categoria de 30 → 30 palavras distintas; o 31º não repete o 30º;
  "Qualquer categoria" não repete até esgotar o banco.
