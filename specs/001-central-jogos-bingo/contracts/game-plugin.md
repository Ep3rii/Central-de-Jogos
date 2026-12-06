# Contrato: Plugin de jogo

Um jogo é composto de dois módulos com o mesmo `id`:

- **Regras**: `public/core/games/<id>.js` (ES module, roda no app e no Node), registrado em `public/core/games/index.js`.
- **Cliente**: `public/games/<id>/client.js` (ES module) + opcional `public/games/<id>/style.css`.
- **Arte (opcional, feature 004)**: `public/games/<id>/icon.svg`, quadrada, usada nos cartões da
  central, do painel do host e das salas na rede. Sem ela, a central mostra `meta.icon` (emoji).

## Regras (núcleo)

```js
import { GameError } from '../errors.js';

export const meta = {
  id: 'bingo', name: 'Bingo', icon: '🎱',
  description: 'Texto curto para o catálogo',
  minPlayers: 1, maxPlayers: 200,
  // Opcionais (feature 006), repassados por catalog():
  playersLabel: 'Para quantos quiserem', // faixa de jogadores escrita pelo jogo
  shortDescription: 'Uma frase curta.',  // até 90 caracteres, termina em ponto
  color: 'sun',                          // 'sun' | 'orange' | 'cream' | 'mint'
  options: [ /* OptionSpec — ver protocol.md */ ],
};

/** @returns {GameInstance} */
export function create(ctx, options) { /* ... */ }
```

Campos opcionais de `meta` usados nos cartões da central (feature 006,
`specs/006-polimento-central/data-model.md` › JogoDoCatalogo):

- `playersLabel`: texto da faixa de jogadores (ex.: "Em duplas por mesa ou contra o computador").
  Sem ele, a central monta o texto a partir de `minPlayers`/`maxPlayers`.
- `shortDescription`: uma frase completa, até 90 caracteres, terminando em ponto, sem "…" (cabe em
  2 linhas a 320 px). Sem ela, a central usa `description`, que continua completa e acessível.
- `color`: cor de destaque do cartão, uma de `sun`, `orange`, `cream`, `mint`. Valores fora da lista
  são ignorados e a central usa o ciclo pela posição; jogos vizinhos não devem repetir a cor.

Use apenas APIs disponíveis no navegador e no Node (sem `require`, `fs`, `Buffer`…).

`options` chega já normalizado pela central: chaves desconhecidas são removidas e valores ausentes
recebem `default`. O plugin ainda deve validar faixas.

### `ctx` (fornecido pela central)

| Membro | Descrição |
|--------|-----------|
| `ctx.players()` | Lista atual `[{id,name,connected}]` (id público). |
| `ctx.update()` | Agenda o envio de um novo `state` para todos. Chamar após qualquer mutação. |
| `ctx.emit(event, to?)` | Evento transitório. `to`: omitido = todos; `'host'`; ou id público de jogador. |
| `ctx.toast(message, level, to)` | Aviso para um destinatário (mesma regra de `to`). |
| `ctx.random()` | Número em [0,1). Injetável em testes. |
| `ctx.setTimeout(fn, ms)` / `ctx.clearTimeout(h)` | Timers que a central cancela automaticamente ao encerrar o jogo. |
| `ctx.now()` | *(opcional, feature 003)* Relógio em ms. Padrão `Date.now`; injetável no construtor do Hub (`new Hub({ now })`) para testes com relógio simulado. |
| `ctx.session` | *(opcional, feature 003)* Objeto livre, um por `gameId`, mantido pela sala enquanto ela existir e **preservado entre `endGame` e `startGame`** (ex.: placar da sessão). Outra sala começa com um objeto vazio. Guarde só dados serializáveis. |

Os membros marcados como opcionais foram acrescentados depois: jogos antigos (como o Bingo) não
precisam usá-los.

### `GameInstance`

| Método | Obrigatório | Descrição |
|--------|-------------|-----------|
| `onPlayerJoin(player)` | sim | Jogador entrou (inclusive no meio da partida). |
| `onPlayerLeave(player)` | sim | Jogador saiu ou foi removido (definitivo). |
| `onAction(actor, type, payload)` | sim | `actor` = `{role:'host'}` ou `{role:'player', id, name}`. Lança `GameError(msg)` para recusar (vira `400`). Pode retornar um resultado serializável. |
| `view(viewer)` | sim | Estado serializável para `viewer` (`{role:'host'}` ou `{role:'player', id}`). Nunca vaze dados privados de outros jogadores. |
| `dispose()` | não | Libera recursos ao encerrar. |
| `onPlayerStatus(player)` | não | *(feature 003)* A conexão do jogador mudou (`player.connected`). Ver garantias abaixo. |
| `holdsPlayer(id)` | não | *(feature 003)* Devolve `true` para que a central **não** remova o jogador (id público) por inatividade. |

#### Ganchos opcionais (feature 003) — retrocompatíveis

Todos são opcionais: se o jogo não os define, a central se comporta exatamente como antes.

- **`onPlayerStatus(player)`** — `player` = `{id, name, connected}`. A central chama:
  - **só em transição real** de `connected`: guarda o último valor avisado por jogador, então um
    segundo fluxo do mesmo aparelho ou uma nova varredura não geram aviso repetido;
  - **no máximo uma vez por transição**, mesmo quando a queda passa por `sweepStale` (conexão sem
    sinal) e pelo fechamento dos fluxos — um único ponto no hub trata `attachPlayer`, o fim dos
    fluxos e `sweepStale`;
  - **nunca** para um jogador já removido (depois de `onPlayerLeave`: kick, "Sair" ou remoção por
    inatividade).
  
  O valor inicial de `connected` chega em `onPlayerJoin`; quem já estava na sala quando o jogo
  começou aparece em `ctx.players()`. Erros lançados pelo gancho são registrados e ignorados.
- **`holdsPlayer(id) → bool`** — consultado por `sweepStale` antes de remover da sala um jogador
  desconectado há mais de `REMOVE_AFTER` (`public/core/api.js`). Enquanto devolver `true`, o jogador
  fica na sala (desconectado) e o jogo continua responsável por ele (ex.: prazo de reconexão de uma
  partida em andamento). Ao devolver `false`, a remoção normal volta a valer na próxima varredura.
  Só `true` estrito retém; erro lançado conta como `false`.

## Cliente

```js
// public/games/<id>/client.js
export function mount(root, api) {
  // root: HTMLElement vazio dedicado ao jogo
  return {
    update(view) {},      // chamado a cada `state` com game.view
    onEvent(event) {},    // eventos de ctx.emit
    unmount() {},         // limpar timers/listeners
  };
}
```

`api`:

| Membro | Descrição |
|--------|-----------|
| `api.role` | `'host'` ou `'player'` |
| `api.me` | `{id, name}` do jogador (ou `null` no host) |
| `api.send(type, payload)` | `Promise` com `result`; rejeita com `Error(message)` em erro. |
| `api.toast(message, level)` | Mostra aviso local. |
| `api.lobby()` | Último `Lobby` recebido. |
| `api.vibrate(pattern)` | Vibra se suportado. |
| `api.speak(text)` | Fala o texto se a voz estiver ativada (host). |

A central carrega `style.css` do jogo ao montar e o remove ao desmontar.

O cliente pode usar `h`, `fill`, `modal`… de `/js/ui.js` e os ícones da marca de `/js/icons.js`
(`icon(nome)`); as cores da marca estão nas variáveis CSS `--navy`, `--orange`, `--sun`, `--cream`.

### Layout em paisagem e no "Jogar também" (feature 005)

Contrato completo: [`specs/005-navegacao-etapas/contracts/layout.md`](../../005-navegacao-etapas/contracts/layout.md).
Um jogo novo deve:

- ter no `style.css` um bloco `@media (orientation: landscape) and (max-height: 500px)` (paisagem
  baixa, ex.: celular deitado) em que a ação principal e o tabuleiro/cartela aparecem **juntos e
  inteiros**, sem rolar, com alvos de toque ≥ 44 px;
- não depender de `:has()` para o layout essencial (WebViews antigas o ignoram): use classes postas
  pelo `client.js` (ex.: `has-board` do `match-ui.js`);
- calcular alturas com os tokens `--topbar-h` (barra do jogador) e `--bottombar-h` (barra fixa de
  baixo), nunca com valores fixos como `69px`; no painel do host em jogo, a altura de cima é
  `var(--ingame-chrome-h, 90px)`;
- funcionar dentro da área rolável do host (`.host-pane` e, no "Jogar também", `.host-play-pane`):
  barras aderentes usam `top: 0` relativo à área, e sobreposições de tela inteira (celebração,
  confete) vão para `document.body`, fora da área isolada.

O E2E de layout (`node tests/e2e/layout.mjs`) confere essas garantias para o Bingo e o Jogo da
Velha; acrescente lá as checagens do jogo novo.

### Seletores (`/js/picker.js`)

Não use o `<select>` puro na interface do jogo: no Android ele abre um diálogo branco do sistema,
fora da identidade visual. Use o seletor da marca, que abre uma folha inferior no celular e um cartão
central a partir de 720 px, com as cores e fontes do app:

```js
import { enhanceSelect, pickerField, getPicker } from '/js/picker.js';

// Campo pronto: rótulo + seletor + dica com a `description` da opção escolhida (P13).
const sel = h('select', { name: 'pattern' }, patterns.map((p) => h('option', { value: p.value }, p.label)));
form.append(pickerField('Padrão de vitória', sel, patterns)); // patterns: [{ value, label, description? }]
// Ou sem montar o select: pickerField('Cartelas', { name: 'cards', value: 1, choices })

// Select que você já posiciona: coloque `p.el` no lugar do select.
const p = enhanceSelect(autoSel, { label: 'Sorteio automático' }); // { el, trigger, select, sync, open, close, destroy }
```

- O `<select>` real continua no DOM, oculto, e é a fonte da verdade: `select.value`, o envio do
  formulário e os ouvintes de `change` continuam funcionando. Escolher um item define `select.value` e
  dispara `input` e `change` (com bubbling).
- O seletor reflete sozinho as mudanças feitas por código em `select.value`, `selectedIndex`,
  `disabled` e nas opções (incluir, remover, renomear). Se mudar `option.selected` diretamente, chame
  `getPicker(select).sync()`.
- Use rótulos curtos nas opções; a explicação vai em `description` (ou `data-description` na
  `<option>`) e aparece na lista e abaixo do campo. Rótulos longos terminam em reticências a 320 px.
- Esc, o toque fora da lista e o botão voltar do Android fecham só a lista, sem fechar o modal de baixo.
  O foco volta ao botão. Setas, Home/End, Enter/Espaço e a busca pela primeira letra funcionam no teclado.

### Confirmações (`confirmDialog` em `/js/ui.js`)

Pelo mesmo motivo, não use `confirm()`, `alert()` nem `prompt()`: no Android eles abrem o diálogo
branco do sistema. Para pedir confirmação, use o diálogo da marca:

```js
import { confirmDialog } from '/js/ui.js';

if (!(await confirmDialog('Encerrar o jogo?', 'Todos voltam ao lobby.', { confirmLabel: 'Encerrar jogo', danger: true }))) return;
```

- Resolve `true` só no botão de confirmar. "Cancelar", o X, o toque fora, Esc e o botão voltar do
  Android resolvem `false`. O foco começa em "Cancelar".
- A promessa tem `dismiss()` para fechar por código, o que equivale a cancelar.
- Para avisos, use `toast()`.
