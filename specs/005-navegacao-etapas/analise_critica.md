# Análise crítica: telas do JuntaAí

**Data:** 06/12/2026
**Telas analisadas:** Home ("Olá, S25"), Criar sala, Entrar na sala (Android, tema escuro)

---

## Diagnóstico

O "algo" que está faltando é **vida**. A estrutura e o fluxo agora estão bons: home com duas ações claras, criar e entrar em telas separadas. O que falta é o que deixaria o app com cara de jogo de grupo: personalidade além da home, movimento, gente na tela e cor. Hoje ele parece um utilitário bem-feito, não uma festa.

---

## O que já funciona

- **A hierarquia da home é clara:** uma ação principal laranja (Criar sala) e uma secundária (Entrar na sala).
- **Ficou consistente:** mesma paleta, mesmas fontes (Fredoka e Nunito) e ícones do mesmo estilo nas três telas.
- **O nome ficou leve:** "Olá, S25" com o lápis de editar substitui o formulário pesado que havia antes.
- **A navegação é simples:** cada tela tem um título e o botão de voltar.

---

## Problemas, por tela

### Home

| # | Problema | Por que importa |
|---|---|---|
| H1 | Mais da metade da tela está vazia; o conteúdo acaba no primeiro terço | Dá a sensação de "inacabado" |
| H2 | O selo "Rede local · sem internet" sumiu | A promessa principal do app não aparece em nenhuma tela |
| H3 | "S25" parece nome do aparelho, não de uma pessoa | Soa robótico; a galera vê esse nome na sala |
| H4 | O mascote só aparece aqui, parado | A personalidade da marca não continua nas outras telas |
| H5 | Os botões principais ficam no topo, longe do polegar | Pior de alcançar com uma mão em celulares grandes |

### Criar sala

| # | Problema | Por que importa |
|---|---|---|
| C1 | O botão desabilitado "Escolha um jogo" fica marrom-ferrugem, com texto escuro quase invisível | Parece quebrado, não "aguardando escolha" |
| C2 | Nenhum jogo vem pré-selecionado | Um toque a mais em todo uso |
| C3 | "1+ jogadores" no Jogo da Velha (deveria ser 2); no Bingo, "1+" também soa estranho | O usuário passa a desconfiar das informações |
| C4 | As descrições são cortadas no meio da frase ("marcam a…", "antes…") | Leitura truncada, sem como ver o resto |
| C5 | O nome da sala aparece antes do jogo | A decisão principal (o jogo) fica abaixo de uma secundária que já vem preenchida |
| C6 | Bingo tem bloco amarelo e Jogo da Velha tem bloco marinho | Não há um sistema de arte por jogo; vai piorar com 11 jogos |
| C7 | Não dá para ver o estado "selecionado" com clareza em todas as situações | O usuário não confirma a escolha antes de criar |

### Entrar na sala

| # | Problema | Por que importa |
|---|---|---|
| E1 | "Não encontrou a sala?" é uma pergunta sem resposta nem ação | Parece um texto de ajuda que não carregou |
| E2 | "Não encontrou a sala?" tem o mesmo peso de "Nenhuma sala encontrada ainda." | A hierarquia some: tudo parece igualmente importante |
| E3 | "Procurando salas…" é texto estático | Não há sinal de que a busca está acontecendo |
| E4 | O QR code fica num cartão no meio | Quando nada aparece, ele é o caminho mais confiável e deveria ser a ação principal |
| E5 | O campo de endereço manual sempre visível | É um caso raro e polui a tela |
| E6 | Três cartões empilhados para uma única tarefa | A tela fica fragmentada; o olho não sabe por onde começar |

---

## Os 5 motivos do "falta algo"

1. **A personalidade para na home.** O mascote e o tom brincalhão não aparecem nos momentos que mais precisam deles: busca, lista vazia, erro, espera, vitória.
2. **Não há movimento nem retorno ao toque.** Nada anima, nada responde ao toque (nem vibração), e a busca não mostra que está acontecendo.
3. **Não há gente na tela.** É um app de grupo e não aparece ninguém: nenhum avatar, nenhum "Bia e mais 3 estão na sala".
4. **A cor é monótona.** É cartão marinho sobre fundo marinho; só o botão laranja se destaca. O amarelo e o creme quase não aparecem, e uma cor por jogo daria variedade.
5. **A composição fica pesada no topo.** Títulos enormes em cima e espaço vazio embaixo, com os botões principais longe do polegar.

---

## Recomendações, por impacto

| Prioridade | Mudança | Resolve | Esforço |
|---|---|---|---|
| 1 | Home com **"Salas por perto" ao vivo** (quem entra é a maioria: 1 host para N convidados) e um carrossel dos jogos com as cores de cada um | H1, 3, 4 | Médio |
| 2 | **Radar animado com o mascote** na busca; QR como ação principal quando nada for encontrado; endereço manual recolhido em "Outras formas de entrar" | E1–E6, 1, 2 | Médio |
| 3 | Jogo pré-selecionado (o último jogado ou o primeiro da lista) e botão desabilitado com estilo neutro e dica ao lado | C1, C2, C7 | Baixo |
| 4 | Corrigir os números de jogadores e encurtar as descrições para até 2 linhas (o resto vai numa tela de detalhes) | C3, C4 | Baixo |
| 5 | Selo "Rede local · sem internet", com o nome da Wi‑Fi quando disponível | H2 | Baixo |
| 6 | Mascote em outras poses (procurando, esperando, comemorando), vibração ao tocar e animações curtas | H4, 1, 2 | Médio |
| 7 | Botões principais na metade de baixo da tela, títulos menores e o jogo antes do nome da sala | H5, C5, 5 | Baixo |
| 8 | Uma cor de bloco por jogo, tirada da paleta (laranja, amarelo, creme, marinho‑2 e tons de apoio) | C6, 4 | Baixo |
| 9 | Nome padrão mais simpático ("Jogador 1") ou pedir o nome na primeira abertura | H3 | Baixo |

---

## Próximos passos sugeridos

1. **Ganhos rápidos** (itens 3, 4, 5, 7, 8 e 9): baixo risco, melhoram a percepção na hora.
2. **Home viva** (item 1): a mudança de maior impacto; vale aprovar um desenho antes.
3. **Busca com radar e mascote** (itens 2 e 6): é o que mais traz o "algo" que está faltando.
