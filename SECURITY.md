# Política de Segurança

## Modelo de uso

A Central de Jogos (app Android e host Node.js) foi feita para **redes locais de confiança**
(casa, sala de aula, evento), sem internet. Ela usa HTTP sem criptografia e não tem contas de
usuário.

- No app, o privilégio de host fica na própria tela do painel; outros apps do mesmo celular **não**
  ganham acesso por `localhost`. Outro aparelho só controla a sala com a chave de host.
- POSTs exigem `Content-Type: application/json` e mesma origem (proteção contra CSRF); o cabeçalho
  `Host` é conferido (proteção contra DNS rebinding); tentativas erradas de chave são limitadas.

- Somente o aparelho que roda o servidor (ou quem tem a **chave de host** exibida no console)
  pode iniciar/encerrar jogos, sortear números e remover jogadores.
- Cada jogador recebe um identificador secreto aleatório, guardado apenas no seu aparelho.
- O servidor não grava nada em disco e não envia dados para fora da rede local.

Recomendações:

- Não exponha a porta da central à internet (sem redirecionamento de portas no roteador).
- Prefira o hotspot do aparelho host ou uma rede Wi‑Fi privada.
- Gere uma chave nova a cada sessão (padrão) ou defina `--key` com um valor difícil de adivinhar.

## Versões suportadas

| Versão | Suporte |
| ------ | ------- |
| 2.x    | ✅      |
| < 2.0  | ❌      |

## Como relatar uma vulnerabilidade

Abra uma *issue* no repositório **sem detalhes exploráveis** pedindo um contato privado, ou use
o recurso "Report a vulnerability" (Security Advisories) do GitHub. Respondemos em até 7 dias.
