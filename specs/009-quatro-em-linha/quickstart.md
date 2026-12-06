# Quickstart: validar o Quatro em Linha

Roteiro de validação da feature 009. Regras e IA: [contracts/quatro-rules.md](./contracts/quatro-rules.md);
tela: [contracts/quatro-board-ui.md](./contracts/quatro-board-ui.md); critérios: [spec.md](./spec.md).

## Pré-requisitos

- Node.js ≥ 20 (testes e host desktop); Node ≥ 24 e Android SDK só para gerar o APK.
- Playwright instalado à parte, só para o E2E de layout (fora do `npm test`).
- Para o teste final: 2 celulares Android na mesma rede, com a versão desta entrega.

## 1. Testes automáticos

```bash
npm test
```

Esperado: todos passam, incluindo

| Arquivo | Confere |
| --- | --- |
| `tests/quatro.test.js` | Gravidade; recusas com as 4 mensagens (SC-002); vitória nas 4 direções, nas bordas, com 5+ e com linha dupla, com `winCells` exato (SC-003); empate na 42ª peça; 42ª peça que forma linha é vitória; `applyMove` não muda o estado; `legalMoves` × `applyMove`; `viewFor` igual para todos; `howTo`; `columnLabel` e `moveAnnouncement`. |
| `tests/quatro-ai.test.js` | Táticas de médio/difícil em 100% das posições; fácil completa 40–60% e bloqueia só por acaso; séries com semente fixa: médio > fácil (N = 200), difícil > médio e difícil > fácil (N = 40 cada), cada uma ≥ 70% das decididas; nenhuma jogada ilegal; maior tempo de `ai.choose` < 1 100 ms (meta do difícil ≤ 300 ms); jogada de reserva do `cpu.js` nunca usada; variedade; decide só pela visão (SC-004). Arquivo em ~120 s. |
| `tests/quatro-match.test.js` | Três modos com o Quatro em Linha; cores sorteadas na 1ª partida e troca de quem começa na revanche; quem ganha fica (vencedor fica, empate manda os dois ao fim); mesa contra o computador conta só em "vs. computador"; demonstração não conta; visão pública = visão dos assentos; 8 jogadores em 4 mesas com visão em < 1 s (SC-007). |
| `tests/match-ui.test.js` | Casos novos: `texts.win` acrescenta o motivo ("Você venceu! / Você perdeu. / Ana venceu (Laranja). Quatro em linha."); sem ele, textos do Jogo da Velha iguais aos de antes. Casos existentes sem mudança. |
| `tests/catalog-meta.test.js` | Ficha do Quatro em Linha (faixa sem "1+", descrição curta ≤ 90 caracteres numa frase, cor `mint`) e vizinhos sem cor repetida. |
| `tests/velha*.test.js`, `tests/bingo.test.js`, `tests/match-*.test.js` | Casos existentes inalterados e passando (SC-008); o único acréscimo é o de `match-ui.test.js` acima. |

## 2. E2E de layout (Playwright)

```bash
node tests/e2e/layout.mjs
```

Esperado nos 9 tamanhos do script (320×640, 360×740, 412×915, 800×1280, 1280×800, 568×320,
640×360, 740×360, 915×412), para jogador e "Minha jogada" do host:

- grade inteira visível e sem rolagem horizontal da página;
- cada `.quatro-col` com largura ≥ 44 px (exceto a miniatura não tocável da lista do host);
- em paisagem baixa, grade e status da partida visíveis juntos sem rolar;
- botões fora da grade com ≥ 44 px;
- capturas geradas em `tests/e2e/out/` (nos dois temas, se a 007 já estiver entregue).

## 3. Host desktop no navegador (fumaça)

```bash
node server/index.js
```

1. Abrir o endereço mostrado no console, criar sala com **Quatro em Linha** (cartão menta, faixa "Em
   duplas por mesa ou contra o computador", descrição em até 2 linhas em 320 px).
2. Abrir dois jogadores em outras abas (ou celulares). Modo "Escolha do host", iniciar.
3. Conferir: cada um vê a sua cor (Laranja começa); a peça cai na casa mais baixa; coluna cheia
   recusa com "Coluna cheia."; toque fora da vez não joga; a jogada aparece no outro em < 1 s.
4. Formar quatro em linha na diagonal: as peças vencedoras ficam destacadas em todos os aparelhos, o
   resultado diz "… Quatro em linha." e o vencedor vê o mascote comemorando.
5. Revanche: quem começou antes agora não começa.
6. Trocar para "Quem ganha fica" com 3 jogadores; conferir fila e entrada automática.
7. Jogar sozinho contra o computador nos três níveis; abrir a demonstração difícil × médio no host;
   placar mostra "vs. computador" separado e a demonstração não conta.
8. Ligar "reduzir movimento" no sistema (ou emular `prefers-reduced-motion: reduce` no navegador):
   a peça aparece direto na casa, sem queda; o destaque da vitória fica estático.
9. Com leitor de tela (TalkBack), tocar numa coluna: anuncia a coluna, a casa onde a peça caiu e a
   jogada do adversário.
10. Ver a grade em escala de cinza (ajuste de acessibilidade do aparelho): as peças se distinguem
    pelo anel da amarela.
11. Se a feature 007 já estiver entregue, repetir os passos 3, 4 e 10 no tema claro e no escuro:
    peças, anel, destaque da vitória e sugestão visíveis nos dois.

## 4. Emulador e aparelhos reais

1. `npx cap sync android` e `android/gradlew.bat assembleDebug`; instalar por cima da versão
   anterior (mesma chave), conferir que nome salvo e último jogo continuam.
2. **Aparelho host de referência**: demonstração difícil × difícil até o fim; nenhuma jogada do
   computador passa de 2 s e o "pensar" do difícil (`ai.choose`) fica em ≤ 500 ms (cronometrar as
   mais demoradas, no meio da partida). Ao mesmo tempo, dois jogadores numa mesa entre pessoas:
   suas jogadas continuam aparecendo em < 1 s enquanto o difícil pensa (a busca é síncrona e
   bloqueia o host).
3. **SC-009 (dono, 2 aparelhos reais)**: começar a primeira partida a partir de Criar sala em menos
   de 1 min (SC-005); partidas entre pessoas e contra o computador nos três
   níveis, revanche, "quem ganha fica", reconexão (bloquear a tela ou sair e voltar em menos de
   5 min: a partida continua; passar de 5 min: o adversário pode reivindicar) e encerrar no meio
   (todas as mesas sem resultado, nada no placar). Aprovação do dono antes de marcar a feature como
   concluída.

## Critério de pronto

Testes automáticos verdes, E2E de layout sem falhas, fumaça do item 3 conferida, tempo do
computador conferido no aparelho de referência e aprovação do dono (SC-009) registrada no
PENDENCIAS.md.
