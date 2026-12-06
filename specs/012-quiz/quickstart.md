# Quickstart: validar o Quiz (feature 012)

Referências: [spec](./spec.md), [protocolo](./contracts/quiz-protocol.md),
[banco](./contracts/quiz-bank.md), [telas](./contracts/quiz-ui.md),
[modelo de dados](./data-model.md).

## Automático

```bash
npm test
```

Esperado: todos passam, incluindo os arquivos novos:

- `tests/quiz.test.js` — fluxo com relógio e temporizadores simulados: `setup → intro (3 s) → open →
  reveal → scores → … → podium`; fechamento antecipado quando todos os aptos conectados respondem
  (e quando o último apto conectado que faltava cai), mas não quando todos os aptos caem; tolerância
  de rede de 0,5 s no fim do tempo; rodada padrão em ≤ 360 s no relógio simulado (SC-005); todos
  saem no meio → volta às opções; recusas com as mensagens do contrato (tempo, repetida,
  pausa, entrou depois, autor, alternativa inválida, pergunta já fechada); pausa e retomada sem
  contar o tempo pausado; `skip` antes e depois da revelação (totais recalculados); `next`;
  avanço automático ligado e desligado; entrada no meio (`joinedAtIndex`), queda e volta com os
  pontos mantidos, saída tirando do placar; "Jogar também" com `setHostPlayer`.
- `tests/quiz-scoring.test.js` — pontuação (SC-002): acerto em 0 s = 1000, na metade = 750, no último
  ms ≈ 500, nunca fora de 500–1000; erro e sem resposta = 0; pausa; pergunta anulada; empates
  (1º, 1º, 3º) no placar e no pódio; ninguém pontuou → sem vencedor; placar da sessão (vitórias e
  pódios) preservado entre `endGame` e `startGame` pelo `Hub` real e sem contar rodada encerrada no
  meio.
- `tests/quiz-hidden.test.js` — informação oculta (SC-003): visões idênticas de host e jogadores em
  todas as fases antes de `reveal` para rodadas que só diferem na alternativa certa; nenhuma visão
  ou evento com texto de pergunta da festa preparada ou futura; nenhum jogador vê a escolha de outro;
  o grafo de imports de `public/games/quiz/` não alcança `public/core/quiz/bank.js`.
- `tests/quiz-bank.test.js` — formato e conteúdo do banco (regras de `contracts/quiz-bank.md`),
  ≥ 300 perguntas, ≥ 50 por categoria, ≥ 10 por nível; três rodadas seguidas de 10 com todas as
  categorias trazem 30 ids diferentes; rodada só com Ciências só traz Ciências; inéditas
  insuficientes → recusa sem `onShortage`, menos perguntas com `fewer`, completa com `repeat`.
- `tests/quiz-party.test.js` — `validatePartyQuestion` (100% dos casos inválidos da US4 cenário 2
  com a mensagem certa, SC-009), `normalizeAlt` ("São Paulo" = " sao  paulo "), `party-store`
  com `Storage` simulado (gravar, ler, valor ilegível, limite de 50, ids mantidos ao editar,
  `pickForRound` só com inéditas e `allowUsed`), `stageParty` em lotes e recusa do lote inválido,
  origem `mix` com as da festa primeiro, `party` com menos perguntas que a quantidade, recusa de
  pergunta da festa já usada sem `onShortage: 'repeat'` (FR-022).
- `tests/quiz-load.test.js` — 30 jogadores simulados no `Hub` respondendo ao mesmo tempo: as 30
  respostas registradas e a visão com o placar gerada em < 1 s após a revelação (SC-008).
- `tests/catalog-meta.test.js` (existente) — passa com o Quiz no catálogo (textos, cor e vizinhos).
- `tests/host-player.test.js` (existente, caso novo) — `hostPlayer.id` reflete o jogador atual e
  volta a `null` ao sair.

E2E de layout (fora do `npm test`, como na 005/006): `node tests/e2e/layout.mjs`. Novas garantias:

- Jogador em 320×568 retrato e 568×320 paisagem baixa, com pergunta de 140 caracteres e 4
  alternativas de 60: nada rola (horizontal ou vertical), nenhuma reticência, alternativas ≥ 44 px,
  enunciado ≥ 17 px e alternativas ≥ 15 px, grade 2×2 em paisagem.
- Painel do host em 360×740 e 1280×800 nas fases `open`, `scores` e `podium`; editor "Perguntas da
  festa" a 320 px com alvos ≥ 44 px.
- Contraste do texto ≥ 4,5:1 nas alternativas, na certa e na errada (em todos os temas disponíveis).
- "Reduzir movimento" emulado: nenhuma animação rodando na barra de tempo, na revelação e no pódio.
- Capturas em `tests/e2e/out/` (pergunta aberta, revelação, placar, pódio, editor).

## Manual — app Android e navegador

Pré-requisito: APK da versão 3.x.0 instalado **por cima** da versão anterior (sem desinstalar), dois
aparelhos na mesma rede; opcionalmente um terceiro navegador.

1. **Criar e começar (SC-004)**: Criar sala → Quiz → "Iniciar Quiz" → opções sugeridas → "Começar
   rodada" em menos de 1 min. O jogador vê "O host está preparando o Quiz" com o mascote.
2. **Pergunta (US1)**: aviso de 3 s; enunciado e alternativas aparecem juntos nos dois aparelhos
   (diferença < 1 s); tocar trava a resposta com vibração e "Resposta enviada"; o host mostra o nome
   como "respondeu" sem dizer o quê; com todos respondendo, a pergunta fecha antes do tempo.
3. **Revelação e placar (US2)**: certa com ✓ e "Certa", errada com ✗ e "Sua resposta"; host mostra a
   contagem por alternativa; placar com "+pontos" e posição; após ~8 s a próxima começa sozinha.
4. **Perguntas da festa (US4)**: com "Jogar também" ligado, escreva 3 perguntas (uma com 2
   alternativas); tente salvar uma inválida e confira a mensagem; jogue "Misturar": as da festa
   aparecem com "Da festa"; no celular do host aparece "Você escreveu esta pergunta" e ele não pontua.
   Jogue de novo "Só as da festa" na mesma sala: aparece o aviso de perguntas inéditas insuficientes
   (nada se repete sem "Liberar as já usadas"). Feche e abra o app: as perguntas continuam salvas e
   marcadas "Usada nesta sessão" só enquanto a sala existir.
5. **Controle e conexão (US5)**: pause e retome (tempo continua de onde parou); pule uma pergunta
   (ninguém pontua); desligue o avanço automático e use "Próxima pergunta"; derrube o Wi‑Fi do
   jogador por ~1 min e volte: pontos mantidos; entre com um terceiro navegador no meio: "Você entra
   na próxima pergunta".
6. **Pódio**: três primeiros com empates; mascote "comemorando" no host e no celular de quem ganhou;
   placar da sessão atualizado; "Nova rodada" não repete perguntas (US3).
7. **Encerrar no meio**: "Encerrar jogo" durante uma pergunta: todos voltam ao lobby, sem pódio e sem
   vitória no placar da sessão.
8. **Telas**: celular deitado (grade 2×2 sem rolar); "Reduzir movimento" ligado no Android (nada
   anima, o número dos segundos continua visível); tema claro e escuro se a 007 já estiver entregue.
9. **Rodada completa (SC-005)**: 10 perguntas com opções sugeridas terminam em até 6 min.
10. **Conteúdo do banco**: o dono lê uma amostra de 30 perguntas (5 por categoria) e confirma o
    checklist de conteúdo do contrato do banco.

**Aprovação (SC-010)**: o dono valida os passos 2–7 em 2 aparelhos reais (host com "Jogar também" e um
jogador) e aprova o Quiz para o catálogo.
