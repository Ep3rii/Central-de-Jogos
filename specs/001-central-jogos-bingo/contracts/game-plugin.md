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
  options: [ /* OptionSpec — ver protocol.md */ ],
};

/** @returns {GameInstance} */
export function create(ctx, options) { /* ... */ }
```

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

### `GameInstance`

| Método | Obrigatório | Descrição |
|--------|-------------|-----------|
| `onPlayerJoin(player)` | sim | Jogador entrou (inclusive no meio da partida). |
| `onPlayerLeave(player)` | sim | Jogador saiu ou foi removido (definitivo). |
| `onAction(actor, type, payload)` | sim | `actor` = `{role:'host'}` ou `{role:'player', id, name}`. Lança `GameError(msg)` para recusar (vira `400`). Pode retornar um resultado serializável. |
| `view(viewer)` | sim | Estado serializável para `viewer` (`{role:'host'}` ou `{role:'player', id}`). Nunca vaze dados privados de outros jogadores. |
| `dispose()` | não | Libera recursos ao encerrar. |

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
