# Quickstart: validar o polimento da central (feature 006)

Referências: [spec](./spec.md), [contrato](./contracts/central-ui.md), [modelo de dados](./data-model.md).

## Automático

```bash
npm test
```

Esperado: todos passam, incluindo os casos novos de `tests/central-nav.test.js` (`initialGame` com
jogo lembrado / removido / sem histórico; `gameColor` sem vizinhos repetidos com 12 jogos;
`joinPhase` em todas as combinações) e de catálogo (campos opcionais válidos, descrição curta ≤ 90
caracteres terminando em ponto, cor da paleta).

E2E de layout (fora do `npm test`, como na 005): `node tests/e2e/layout.mjs`. Novas garantias:

- Início 360×740 e 412×915: centro dos dois botões abaixo de 50% da altura; nenhum vazio contínuo
  maior que 25% da altura; selo visível.
- Botão inativo (Início sem nome): contraste do texto ≥ 4,5:1.
- Criar: um jogo selecionado ao abrir; grade antes do nome da sala; descrições em ≤ 2 linhas e sem
  reticências a 320/360/412 px; nenhum "1+ jogadores" no Jogo da Velha.
- Entrar com o app simulado sem salas: radar visível no início; em ≤ 12 s, `#scan-qr` vira a ação
  principal; com salas: lista em destaque e `#scan-qr` secundário; no máximo 1 ação principal visível.
- "Reduzir movimento" emulado: nenhuma animação rodando no radar.
- Garantias da 005 (sem estouro, paisagem baixa, alvos ≥ 44 px) em todas as telas alteradas.
- Capturas das três poses do mascote em `tests/e2e/out/`.

## Manual — app Android

1. **Atualização (SC-007)**: com a 3.2.1 instalada e um nome salvo, instale a 3.2.2 **por cima**, sem
   desinstalar: o Android atualiza e "Olá, <nome>" continua.
2. **Início**: botões na metade de baixo, alcançáveis com o polegar; selo "Rede local · sem internet".
3. **Criar sala**: crie uma sala de Jogo da Velha; volte e abra Criar de novo: o Jogo da Velha já vem
   selecionado — confirmar é 1 toque. Confira textos (jogadores, descrição inteira) e cores.
4. **Entrar sem host**: radar animado com o mascote; em ~10 s, "Ler QR code" vira o botão principal e
   aparece a ajuda com "Procurar de novo". "Outras formas de entrar" abre o campo de endereço.
5. **Entrar com host**: a sala aparece em destaque; tocar entra (com vibração curta).
6. **Poses**: espera (host sem jogadores, jogador aguardando) e vitória (BINGO! e Jogo da Velha).
7. **Reduzir movimento** ligado nas configurações do Android: nada anima; tudo continua legível.
8. **Paisagem** no celular: Início, Criar e Entrar sem cortar ações.

Repita 1 a 6 em **2 aparelhos reais** e aprove as poses e a nova Entrar (SC-008) antes de tirar o
release do status de teste.
