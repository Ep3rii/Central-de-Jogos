# Contrato: banco de perguntas e perguntas da festa

## Banco (`public/core/quiz/bank.js`)

Módulo ES só de dados, sem lógica e sem imports, carregado apenas pelo núcleo do host (o cliente do
Quiz não o importa; ver research, Decisão 7).

```js
export const CATEGORIES = [
  { id: 'gerais', label: 'Conhecimentos gerais' },
  { id: 'brasil', label: 'Brasil' },
  { id: 'ciencias', label: 'Ciências' },
  { id: 'geografia', label: 'Geografia' },
  { id: 'esportes', label: 'Esportes' },
  { id: 'entretenimento', label: 'Entretenimento' },
];

// [id, nível, enunciado, CERTA, errada, errada, errada]
export const QUESTIONS = [
  ['ciencias-001', 'f', 'Qual planeta fica mais perto do Sol?', 'Mercúrio', 'Vênus', 'Marte', 'Terra'],
  // …
];
```

(A linha acima é só um exemplo do formato; o texto real é escrito e revisado na implementação.)

### Regras verificadas por `tests/quiz-bank.test.js`

| Regra | Verificação |
| --- | --- |
| Ids | Únicos; formato `^(gerais\|brasil\|ciencias\|geografia\|esportes\|entretenimento)-\d{3}$`. |
| Nível | `f`, `m` ou `d`. |
| Enunciado | 1–140 caracteres após `trim`, igual ao próprio `trim`; sem `<`, `>`, `\n`, `\t`. |
| Alternativas | Exatamente 4; cada uma 1–60 caracteres, igual ao próprio `trim`; distintas por `normalizeAlt` (`public/core/quiz/party.js`). |
| Volume | ≥ 50 por categoria; ≥ 10 de cada nível por categoria; total ≥ 300 (SC-006). |
| Termos proibidos | Nenhum enunciado ou alternativa contém, sem diferenciar maiúsculas e acentos, termos da lista do teste: palavrões comuns e marcadores de conteúdo que envelhece ("atual", "atualmente", "hoje em dia", "neste ano", "este ano", "recorde vigente", "o mais recente", "ainda hoje"). |
| Pergunta sobre "qual destes" | Nenhuma alternativa é "Todas as anteriores" ou "Nenhuma das anteriores" (a ordem é sorteada). |
| Sorteio | Três rodadas de 10 com todas as categorias na mesma sessão trazem 30 ids diferentes (SC-006). |

### Checklist de conteúdo (revisão do projeto em cada lote; FR-019, FR-020)

- [ ] Uma única resposta certa, inequívoca, verificável em material escolar comum.
- [ ] Fato que não muda com o tempo (nada de "atual", recordes, populações exatas, datas futuras).
- [ ] Sem marcas, empresas, produtos, clubes, seleções por resultado recente, entidades (federações,
      comitês, ligas, partidos), nomes de competições ou eventos organizados por elas, obras
      comerciais (filmes, séries, músicas, jogos, personagens) nem pessoas vivas (constituição,
      princípio V; FR-020).
- [ ] Pessoas falecidas só quando forem de conhecimento escolar (ex.: figuras históricas), por fato
      histórico; nunca citações de textos delas.
- [ ] Sem política partidária, religião em disputa, palavrões, temas sensíveis ou estereótipos.
- [ ] Esportes: regras, número de jogadores, objetos, história geral e modalidades.
- [ ] Entretenimento: instrumentos, gêneros musicais e de dança, folclore, festas populares,
      brincadeiras e cultura popular sem autoria comercial.
- [ ] Texto próprio do projeto (não copiado de livros, sites ou programas de perguntas).
- [ ] Erradas plausíveis, do mesmo tipo da certa e com tamanho parecido (não "entregam" a certa).

## Perguntas da festa (`public/core/quiz/party.js`)

Módulo sem dependências, importado pelo núcleo (`quiz.js`) **e** pelo cliente (editor).

```js
export const PARTY_LIMITS = { text: 140, alt: 60, minAlts: 2, maxAlts: 4, stored: 50, perRound: 20, perStage: 5 };
export function normalizeAlt(s) {}          // trim, minúsculas, NFD sem diacríticos, espaços colapsados
export function cleanPartyText(s) {}        // remove caracteres de controle e espaços das pontas
export function validatePartyQuestion(q) {} // → { ok: true, value } | { ok: false, error: 'mensagem pt-BR' }
```

- `value` sai limpo: `text` e `alts` sem caracteres de controle e sem espaços nas pontas,
  alternativas vazias descartadas, `correct` reindexado.
- Mensagens e ordem das checagens: [data-model.md](../data-model.md) › Pergunta da festa.
- O núcleo chama `validatePartyQuestion` em `stageParty` e recusa a ação inteira se um item for
  inválido (nenhum item do lote é guardado).

### Armazenamento no aparelho do host (`public/games/quiz/party-store.js`)

```js
export const PARTY_KEY = 'juntaai.quizParty';
export function loadParty(storage = localStorage) {}            // → { items, error: null | 'unreadable' }
export function saveParty(items, storage = localStorage) {}     // grava { v: 1, items }; valida cada item
export function newPartyId(random = crypto.getRandomValues) {}  // 'p-' + 8 hex
export function pickForRound(items, usedIds, count, allowUsed = false) {}
// → { picked, unusedAvailable }: só as inéditas (ordem do editor); com allowUsed, completa com as
//   usadas na ordem de `usedIds` (as menos recentes primeiro). Nunca repete sem allowUsed (FR-022).
```

- Nunca envia nada à rede; quem envia é o painel do host, por `stageParty`, só ao começar a rodada.
- Falha de gravação (armazenamento cheio ou bloqueado) → aviso "Não foi possível salvar a pergunta
  neste aparelho." e a lista em memória continua até fechar o editor.
