# Quickstart: validar o Sudoku (feature 016)

Referências: [spec](./spec.md) (US1–US6; FR-001–FR-034; SC-001–SC-011),
[contratos](./contracts/), [modelo de dados](./data-model.md), [pesquisa](./research.md).

## Pré-requisitos

- Node.js ≥ 20 para testes, host desktop e o script do banco (≥ 24 só para gerar o APK).
- Para o app: `npm install`, JDK 21 e Android SDK.
- Base de quebra-cabeças da 015 presente (criada pelo Resta Um ou por esta feature).

## Automático

```bash
npm test
```

Esperado: todos passam, incluindo:

- **Grade**: vizinhos (20 por casa), unidades, conflitos só por repetição, contagem por número.
- **Resolvedor**: cada técnica com um caso que elimina e um que não se aplica; classificador devolve
  a camada mais alta usada; grade que pediria tentativa e erro termina com `solved: false`;
  `countSolutions` com 0, 1 e 2+ soluções.
- **SC-001**: 100 desafios por nível (sementes fixas): 100% com solução única pelo contador
  independente, igual à solução guardada; 100% no nível pedido e `solved: true`; fácil com ≥ 36
  números dados; média de números dados fácil > médio > difícil; mesma semente → mesmo desafio.
- **SC-002**: fatias ≤ 25 ms; com relógio simulado, prazo de 2,5 s cai no banco e o total fica
  < 3 s; em tempo real no Node, nenhum desafio gerado passa de 750 ms.
- **Banco**: 24 por nível, únicos e no nível; 50 transformações sorteadas mantêm unicidade e nível.
- **Regras (SC-005)**: dados intocáveis, colocar/trocar/mesmo número apaga, anotar só em casa vazia,
  apagar número e depois anotações, limpeza automática ligada e desligada, anotações escondidas e de
  volta, desfazer até o início, completa com repetições sem conclusão, resolvida com conclusão.
- **Corrida**: mesmo desafio para todos, sem números dados na contagem, jogadas na contagem
  recusadas, entrada no meio jogando com o tempo desde o início, ranking ao vivo por preenchidas,
  empates ao décimo de segundo, fim por todos / tempo / host, classificação final (certas, erradas,
  nome), removido fora da classificação, `endGame` sem placar, placar entre `endGame` e `startGame`.
- **Livre**: desafio por jogador, nível próprio, "Novo desafio" abandona a grade, pausa sem grade na
  visão e com tempo parado, resolvidos no painel do host, troca de modo descarta.
- **SC-004**: nenhuma visão ou evento contém a solução antes do fim; depois, só a do próprio jogador.
- **Reconexão (SC-009)**: grade, anotações, histórico e tempo iguais após 1 e 4 min fora;
  `holdsPlayer` na corrida com `sweepStale` real; "não concluiu" para quem não volta.
- **Carga (SC-003)**: 8 jogadores, uma jogada de cada, visões em < 1 s.
- **Opções**: padrões, gravação, armazenamento ausente ou inválido.
- **Catálogo**: frase curta ≤ 90 caracteres com ponto final, cor diferente dos vizinhos.
- **Base**: quebra-cabeça fictício sem campos opcionais continua com o comportamento do Resta Um.

E2E de layout (fora do `npm test`): `node tests/e2e/layout.mjs`. Novas garantias do Sudoku em
[contracts/sudoku-ui.md](./contracts/sudoku-ui.md) › Garantias conferidas pelo E2E (320×568,
360×740, paisagem baixa, alvos ≥ 44 px, toque na grade sem mudar valores, contraste ≥ 4,5:1, reduzir
movimento, capturas).

Banco (só quando o gerador mudar): `node scripts/sudoku-banco.mjs` regrava
`public/core/games/sudoku-banco.js`; rode `npm test` em seguida.

## Manual — host no computador

1. `npm start` e abra `http://localhost:8080/host`; em 2 abas anônimas (ou celulares), entre como
   Ana e Beto.
2. Inicie **Sudoku** → Corrida, Fácil, 10 min: o host vê "Preparando desafio…" e depois a contagem
   3-2-1; as duas abas mostram a mesma grade ao mesmo tempo.
3. Na Ana: toque uma casa vazia (só seleciona; linha, coluna e bloco destacados), toque um número;
   toque o mesmo número de novo (apaga); toque um número dado e um número do teclado ("Este número
   faz parte do desafio"); Desfazer várias vezes até o início.
4. Ligue o **Lápis**, anote 2 e 6 numa casa; coloque 2 numa casa da mesma linha: o 2 some das
   anotações. Apague o número da casa anotada: as anotações voltam.
5. Coloque um número repetido na linha: as duas casas ficam marcadas (cor + sinal). Em **Opções**,
   desligue o destaque: nada marcado. Recarregue a aba: a opção continua desligada.
6. No host, confira o progresso da Ana mudando em < 1 s a cada número e que a tela do host não mostra
   grades.
7. Termine a grade da Ana (no fácil, poucos minutos): conclusão com o tempo, mascote comemorando e
   "Você terminou em 1º lugar".
8. Deixe o Beto sem terminar e espere o tempo-limite (ou toque **Encerrar corrida**): classificação
   com a Ana à frente e o Beto "não concluiu" com certas e erradas; o Beto vê a solução com as casas
   erradas marcadas; o placar registra as colocações.
9. Abra uma 3ª aba durante uma nova corrida: ela recebe o mesmo desafio com o tempo desde o início e
   aparece no ranking.
10. Feche a aba do Beto no meio da corrida e reabra em menos de 5 min: mesma grade, anotações e
    tempo (que continuou contando).
11. Com a corrida em andamento, **Trocar modo** é recusado ("Encerre a corrida antes de trocar de
    modo."). Depois do fim, **Trocar modo** → Livre: cada um recebe o próprio desafio; a Ana pede "Novo desafio" no médio
    (confirmação se estiver no meio); o Beto pausa (grade oculta, tempo parado) e continua; o host
    vê nível, progresso, tempo e resolvidos.
12. Inicie uma corrida no **Difícil**: o desafio pede anotações; o "Preparando desafio…" dura menos de
    3 s.
13. Encerre o jogo no meio de uma corrida: todos voltam ao lobby sem classificação; inicie o Sudoku
    de novo: o placar da sessão continua.

## Manual — app Android

1. `npx cap sync android` e `android/gradlew.bat assembleDebug`; instale **por cima** da versão
   anterior (sem desinstalar).
2. Host no app; jogadores pelo app e pelo navegador. Repita os passos 2–11.
3. **Tela pequena**: num celular de 320–360 px, jogue um desafio inteiro: grade inteira, teclado
   confortável, nenhum toque na grade coloca número (SC-007).
4. **Paisagem**: deite o celular no meio do desafio: grade e teclado lado a lado, cronômetro visível,
   seleção e lápis iguais.
5. **Tema** (se a 007 existir): troque claro/escuro no meio do desafio: cores mudam na hora, sem
   perder seleção nem progresso; números legíveis em todos os estados.
6. **Reduzir movimento** ligado no Android: contagem só troca números, conclusão com mascote parado,
   nada anima.
7. **Leitor de tela** (TalkBack): casas anunciadas com linha, coluna, conteúdo e "dado".
8. **Tempo de preparo (SC-002)**: no aparelho host de referência (o mais modesto dos dois), com o
   APK de depuração e a WebView inspecionada pelo navegador do computador, rode 10 corridas por
   nível e leia `prep.ms`/`prep.source` na visão do host: todas < 3000 ms.
9. **SC-011**: em 2 aparelhos reais, o dono joga uma corrida completa com tempo-limite (um jogador
   conclui e o outro não) e uma partida no modo livre, e aprova a jogabilidade em tela pequena, o
   lápis, o destaque de conflitos e o ranking do host.
10. **SC-008**: entregue um desafio fácil a uma pessoa que já conhece Sudoku e não leu "Como jogar";
    ela começa a preencher a grade em menos de 30 s.
