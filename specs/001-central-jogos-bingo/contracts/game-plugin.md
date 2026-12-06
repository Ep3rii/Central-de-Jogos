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
