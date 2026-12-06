# Quickstart: validar a navegação em etapas e o layout (feature 005)

Referências: [spec](./spec.md), [contratos](./contracts/), [modelo de dados](./data-model.md).

## Pré-requisitos

- Node.js ≥ 20 para testes e host desktop (≥ 24 para gerar o APK).
- Para o E2E: Chromium do Playwright (o mesmo usado nas verificações anteriores).

## Automático

```bash
npm test
```

Esperado: todos passam, incluindo `tests/central-nav.test.js` (visão a partir do histórico, ação do
"voltar" em cada combinação, nome vazio mantém o anterior, limite de 20 caracteres, sugestão e nome
final da sala com limite de 40 e sem repetir, jogo inicial, destino ao criar no app e no navegador,
texto do status sem "(s)") e `tests/rooms-discovery.test.js` (sala encontrada/perdida, 3 falhas
removem, `stop()` para a atualização, nomes conhecidos).

E2E de layout (fora do `npm test`): `npm i --no-save playwright-core` (uma vez, sem gravar no
`package.json`) e `node tests/e2e/layout.mjs` — sobe um host Node com `timeout`, simula o app para a
lista de salas e o nome da sala, percorre Início/Criar/Entrar, entrada do jogador, lobby e jogo do host (Bingo e Velha),
"Jogar também", janelas, seletor, leitor de QR e `?aviso=` em 320×640, 360×740, 412×915,
800×1280, 1280×800, 640×360, 740×360 e 915×412, e verifica as garantias do
[contrato de layout](./contracts/layout.md). Capturas em `tests/e2e/out/` para o SC-005.

## Manual — app Android (emulador e aparelhos reais)

0. **Atualização** (vale quando a versão instalada já é a 3.2.1 ou posterior, assinada com a chave
   fixa): com ela instalada e um nome salvo, instale um APK mais novo por cima, sem desinstalar — o
   Android trata como atualização e "Olá, <nome>" continua. Quem tem a 3.2.0-teste ou anterior
   (chave temporária da CI) desinstala uma última vez antes da 3.2.1; aí a primeira verificação
   real deste passo é com a versão seguinte.
1. Limpe os dados do app (Configurações › Apps › JuntaAí › Armazenamento) e abra: o campo de nome
   aparece aberto; "Criar sala" e "Entrar na sala" ficam inativos com a dica. Digite o nome e toque Concluir: aparece "Olá, <nome>" com o
   lápis.
2. Toque no lápis, apague o nome e confirme: o nome anterior continua.
3. **Criar sala**: o nome da sala vem "Sala de <nome>"; nenhum jogo selecionado; toque em Jogo da
   Velha e depois em Bingo — só o Bingo fica destacado e o botão diz "Criar sala de Bingo". Edite o
   nome da sala e confirme: o painel abre com esse nome. "Voltar" no painel não reabre a tela Criar.
4. Com uma sala já aberta em outro aparelho com o mesmo nome sugerido, abra Criar: a sugestão não
   repete o nome.
5. **Entrar na sala** com o host do passo 3: a sala aparece em até 5 s; o status diz "1 sala
   encontrada"; tocar entra com o nome do cabeçalho (2 toques desde o início).
6. Volte (Android): a busca para e o início aparece; abra Entrar de novo: a lista recomeça. Sem host
   na rede: status e dicas legíveis, sem cortar.
7. Leia o QR do convite e digite um endereço inválido: comportamento como na 3.1.0.
8. Crie uma sala com nome de 40 caracteres e veja-a na lista de outro aparelho de 360 px: o título
   aparece com reticências, sem rolar para o lado.
9. **"Jogar também"** no host (Bingo e depois Jogo da Velha): nas abas (celular) e lado a lado
   (tablet em paisagem), role o painel e a jogada até o fim — nada passa por cima do topo, da barra
   do jogo ou das abas; trocar de aba mantém a rolagem de cada uma.
10. **Paisagem** no S10e (ou emulador 1080×2280 densidade 480): percorra Início, Criar, Entrar,
    entrada do jogador, lobby e jogo do host, Bingo do jogador (cartela e BINGO! juntos, sem rolar),
    Jogo da Velha (tabuleiro inteiro visível), janelas, seletor e leitor de QR.
11. Gire o aparelho com o nome sendo digitado, com um jogo selecionado em Criar e no meio de uma
    partida: nada se perde. Em paisagem com o teclado aberto, o campo em edição continua visível.
12. Volte de uma sala encerrada pelo host (`?aviso=closed`): o aviso aparece e os dois botões
    continuam visíveis.

Repita 1, 3, 5, 9 e 10 em **pelo menos 2 aparelhos reais** (SC-007) antes de tirar o release do
status de teste.
