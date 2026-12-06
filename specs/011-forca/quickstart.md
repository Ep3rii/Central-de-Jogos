# Quickstart: validar o Jogo da Forca

Referências: [spec](./spec.md) (US1–US4, FR-001–FR-030, SC-001–SC-009),
[protocolo](./contracts/forca-protocol.md), [palavras](./contracts/forca-words.md),
[telas](./contracts/forca-ui.md), [modelo de dados](./data-model.md).

## Pré-requisitos

- Node.js ≥ 20 para testes e host desktop (≥ 24 só para gerar o APK, exigência do Capacitor CLI).
- Para o app: `npm install`, JDK 21 e Android SDK.
- Para o E2E de layout: Playwright disponível fora do `npm test` (como nas features 005 e 006).

## Automático

```bash
npm test
```

Esperado: todos passam, incluindo os arquivos novos:

- `forca-regras.test.js` (SC-002): `A` em `AÇÃO` revela `A` e `Ã`, `C` revela `Ç`; espaços e hífens
  revelados desde o início; letra repetida recusada sem erro; 6 erros encerram sem vencedor; chute
  certo/errado com e sem acentos (`acao` acerta `AÇÃO`, `beija flor` acerta `BEIJA-FLOR`); chute
  errado tira da rodada; vez na ordem, pulando fora/desconectados; quem começa avança a cada rodada;
  bloqueio de 3 s com relógio simulado; pontos por ocorrência (`A` em `BANANA` = 3); empate em
  pontos = vitória compartilhada; rodízio de quem escolhe; todas as mensagens de `validateWord` e
  `validateHint`.
- `forca-plugin.test.js` (com `Hub` real e relógio injetado): fases `setup` → `playing` → `over`;
  opções padrão; fonte jogador recusada com 1 jogador; `choosing` com sorteio, `passChooser`,
  `useBank`, queda de quem escolhe antes de confirmar; jogador sozinho; modo livre com duas letras
  iguais seguidas (a segunda recebe "Essa letra já foi usada."); queda e volta no modo turnos (vez
  pulada, pausa, retomada); entrada e saída no meio da rodada; FR-014; `cancelRound` sem placar;
  placar da sessão e histórico sobrevivem a `endGame` + `startGame`; `dispose` avisa a palavra.
- `forca-hidden.test.js` (SC-003): para cada fase, modo e fonte, as visões do host e de todos os
  jogadores (exceto quem escolheu) e todos os eventos e avisos enviados antes de `over` não contêm a
  palavra, sua forma normalizada nem letras não reveladas.
- `forca-palavras.test.js` (SC-005, SC-006): ≥ 6 categorias × ≥ 30 palavras, todas válidas, sem
  duplicatas nem termos proibidos; 30 rodadas seguidas numa categoria de 30 sem repetir.
- `forca-load.test.js` (SC-001): 12 jogadores, um palpite → host + 12 visões serializadas em < 1 s.
- `forca-ui.test.js`: estado do teclado e motivos (FR-022), rótulo acessível da palavra e textos de
  anúncio (FR-026), grupos de quebra de linha.
- `catalog-meta.test.js`: Forca no catálogo com `playersLabel`, `shortDescription` ≤ 90 caracteres
  terminando em ponto e `color` válida.

Layout (fora do `npm test`):

```bash
node tests/e2e/layout.mjs
```

Esperado (SC-007): com a Forca em andamento, em 320×568, 360×640 e 640×360, sem rolagem horizontal;
palavra de 24 caracteres (trecho de 14), forca, contador, as 26 teclas e "Chutar a palavra" visíveis
sem rolar; teclas ≥ 44 px; host e "Jogar também" sem estouro. Contraste dos textos e do traço da
forca medido nas capturas (tema atual; nos dois temas se a 007 já estiver entregue — SC-008).

## Manual — host no computador

1. `npm start` e abra `http://localhost:8080/host`; em 3 abas anônimas (ou celulares), entre como
   Ana, Beto e Caio.
2. Inicie o **Jogo da Forca**: as opções aparecem com Turnos, Do banco e Qualquer categoria. Toque
   **Começar rodada** (SC-004: menos de 1 min desde o lobby).
3. Confira em todos: lacunas, "Categoria: …", forca vazia, "Erros: 0 de 6", "Vez de Ana".
4. Beto tenta uma letra fora da vez → "Aguarde a sua vez.". Ana repete uma letra já usada → "Essa
   letra já foi usada." e continua com a vez. Ana não joga e o host toca **Pular a vez** → vez de
   Beto, sem erro a mais.
5. Erre letras até 6 → forca completa, palavra revelada, sem vencedor. **Próxima rodada**: começa
   Beto (quem começa avança).
6. Acerte a última lacuna → vitória de quem acertou, mascote "comemorando" no aparelho dele, placar
   da sessão +1.
7. Chute errado → 1 erro, jogador "Você saiu desta rodada"; tire todos por chute errado → sem
   vencedor.
8. Troque para **Livre**: toquem a mesma letra certa em dois aparelhos ao mesmo tempo → só um
   pontua. Erre uma letra → contagem de 3 s só para quem errou. Chute certo → +3 e fim; vence quem
   tem mais pontos (empate → "Vitória de … e …"; placar +1 para cada).
9. Troque para **De um jogador** com só 1 jogador na sala → opção indisponível com "Precisa de pelo
   menos 2 jogadores". Com 3: o sorteado vê o campo; digite `abc1` (recusa), `pé-de-moleque` com dica
   → só ele vê a palavra, escondida até tocar "Mostrar minha palavra" (volta a esconder em 5 s); o
   host não vê a palavra. Com o host em "Jogar também" numa janela larga (≥ 1100 px), quando for a
   vez dele de escolher, o campo aparece oculto enquanto digita e o painel ao lado nunca mostra a
   palavra. Na próxima rodada escolhe o
   seguinte. Teste **Passar a vez de escolher** e **Usar palavra do banco**.
10. Com uma rodada em turnos, feche a aba de quem está na vez → a vez passa; reabra → volta à ordem.
    Feche todas as abas que adivinham → "Rodada pausada"; reabra uma → continua.
11. Escolha uma categoria específica e jogue várias rodadas: a dica respeita a categoria e nenhuma
    palavra se repete.
12. **Cancelar rodada** → sem resultado e sem placar. **Encerrar jogo** no meio de uma rodada →
    aviso "Jogo encerrado. A palavra era …" e todos no lobby; inicie a Forca de novo → o placar da
    sessão continua.
13. Abra **Como jogar** em turnos e em livre, com banco e com palavra de jogador → regras do modo e
    da fonte escolhidos.
14. Com "reduzir movimento" ligado no sistema → letras e partes aparecem sem movimento.

## Manual — app Android e aparelhos reais (SC-009)

Gere o APK (`npx cap sync android` + `android/gradlew.bat assembleDebug`), instale por cima da
versão anterior e, com pelo menos 2 aparelhos reais (host no app, jogadores pelo app e pelo
navegador):

- uma rodada em turnos com palavra do banco;
- uma rodada no modo livre;
- uma rodada com palavra digitada, incluindo o rodízio para o próximo jogador;
- uma desconexão (tela bloqueada ou Wi-Fi desligado) e volta no meio da rodada;
- "Jogar também" do host (o painel não mostra a palavra; no rodízio, o host escolhe quando chegar a
  vez dele);
- encerramento do jogo pelo host;
- conferir 320 px (ou o menor aparelho disponível), paisagem e, se a 007 já existir, os temas claro
  e escuro.

O dono aprova o banco de palavras (SC-005) e registra a validação; só então a Forca é marcada como
concluída em `PENDENCIAS.md` (P9).
