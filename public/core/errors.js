/** Erro exibível ao usuário (mensagem em pt-BR). `status` vira o código HTTP. */
export class GameError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = 'GameError';
    this.status = status;
  }
}
