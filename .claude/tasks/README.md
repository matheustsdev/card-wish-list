# Tarefas do Card Wish List

Testes de cada tarefa: [`docs/test-plan.md`](../../docs/test-plan.md), seção 5. **Nenhuma tarefa começa antes da liberação do desenvolvedor.**

| # | Tarefa | Depende de | Status |
| --- | --- | --- | --- |
| 00 | [Setup](00-setup/spec.md) | Liberação | **concluída** |
| 01 | [Suíte de testes](01-suite-de-testes/spec.md) | 00 | **concluída** (E2E aguardam o schema da 03) |
| 02 | [Regras de negócio](02-regras-de-negocio/spec.md) | 01 | **concluída** (UT-01 a UT-23 passam) |
| 03 | [Banco e servidor](03-banco-e-servidor/spec.md) | 02, P1 e P2 para os SMK | **concluída** (UT passam; SMK-01 e SMK-02 passam no Supabase real em 30/11/2026; SMK-03 passa (escrita anon recusada; leitura checada com o banco vazio, e o RLS ligado sem políticas cobre o resto)) |
| 04 | [Estrutura e temas](04-estrutura-e-temas/spec.md) | 03 | **concluída, com ressalva** (CT-01 a CT-05, UT-41 e UT-42, E2E-28, E2E-35 e E2E-38 passam; E2E-31 e o terceiro teste do CT-01 aguardam o título "Rubi e Ametista" da Tarefa 05) |
| 05 | [Decks e listas](05-decks-e-listas/spec.md) | 04 | **concluída** (CT-06 a CT-13, E2E-01 a E2E-05, E2E-11 a E2E-13, E2E-31 a E2E-34 e E2E-39 passam) |
| 06 | [Busca e importação](06-busca-e-importacao/spec.md) | 05 | **concluída** (UT-24 a UT-27, UT-48, CT-14, CT-15 e E2E-06 a E2E-10 e E2E-30 passam) |
| 07 | [Vendedores e referências](07-vendedores-e-referencias/spec.md) | 05 | **concluída** (CT-16 a CT-18 e E2E-14 a E2E-16 passam no desktop; celular no marco da 11) |
| 08 | [Comparação](08-comparacao/spec.md) | 06, 07 | **concluída** (CT-19 e E2E-17 a E2E-20 passam no desktop; celular no marco da 11) |
| 09 | [Criar lista](09-criar-lista/spec.md) | 05 | **concluída** (CT-20 e E2E-21 a E2E-23 passam no desktop; celular no marco da 11) |
| 10 | [Exportação](10-exportacao/spec.md) | 05 | **concluída** (UT-28, UT-29, UT-46, UT-47, CT-21 e E2E-24 a E2E-27 passam no desktop; E2E-26 com clique forçado aprovado; celular no marco da 11) |
| 11 | [Acabamento](11-acabamento/spec.md) | Todas, P3 | **parte local concluída** (E2E-29, E2E-36, E2E-37 e E2E-40 passam; suíte completa verde em celular e desktop; cobertura 94,66%). P1 e P2 feitas, SMK-01 a SMK-03 passam. Publicação (P3) e SMK-04 pendentes |

## Arquitetura proposta

```
Navegador (React; só tema e tinta em localStorage)
   │ /api/dados e /api/gravar
   v
Servidor Hono  ──Drizzle, DATABASE_URL (pooler 6543)──> Postgres no Supabase (RLS ligado, sem políticas)
   ├──/api/cartas/busca ──> API Lorcast (cache de 24 h)
   └──/api/imagem       ──> cards.lorcast.io (só esse host)
```

- **Só o servidor fala com o banco.** Sem `supabase-js` nem chave `anon` no navegador. O RLS sem políticas fecha a API REST que o Supabase abre sozinho.
- **Sem login**: quem tiver a URL da aplicação pode alterar os dados (D1).
- **Drizzle** para schema, migrações em SQL versionadas e consultas tipadas. Cascatas e limites ficam no banco (`ON DELETE CASCADE`, `CHECK`).
- **Testes sem Docker**: PGlite (Postgres compilado para WebAssembly) com as mesmas migrações.
- **Vite + React + TypeScript**, com Hono para `/api/*`. `yarn dev` sobe as duas partes na mesma porta. Vitest e Playwright. Dependências com `yarn`.
- **Tailwind v4 sobre o CSS do protótipo**: as classes de `design/index.html` ficam na camada `base` de `src/index.css`, e os tokens viram utilitários (`bg-surface`, `text-muted`, `text-accent`). Os utilitários sempre vencem.
- **Sem Zustand**: um contexto React guarda os dados carregados e a fila de gravação.
- **Prévia da exportação em `<canvas>`**: a prévia já é a imagem final, então o RF-25 vale por construção, sem biblioteca.
- **Gravação otimista em lotes**, cada lote em uma transação, com fila e desfazer em caso de erro.

### Uso estimado do plano gratuito

Estimativa, não medição: 10 a 100 decks, 300 a 3.000 cartas.

| Recurso | Uso | Limite gratuito |
| --- | --- | --- |
| Banco | 1,5 a 15 MB | 500 MB por projeto |
| Tráfego | 0,1 a 0,9 GB por mês | 5 GB por organização, dividido com os outros projetos dela |
| Projetos ativos | 1 | 2 no total, somando todas as organizações onde você é dona ou administradora |

## Pré-requisitos do desenvolvedor

| # | Ação | Situação |
| --- | --- | --- |
| P1 | Criar o projeto no Supabase (região `sa-east-1`), se houver vaga entre os 2 projetos ativos gratuitos. Copiar a URL do pooler de transação (porta 6543) para `DATABASE_URL` no `.env.local`. | **Feito** (30/11/2026). Projeto em `us-east-1` (não `sa-east-1`: cerca de 120 ms a mais por requisição, aceitável), pooler `aws-2-us-east-1`, porta 6543. |
| P2 | Aplicar as migrações (`npx drizzle-kit migrate`: `0000` a `0002`) e conferir no painel que as 9 tabelas estão com RLS ligado. | **Feito** (30/11/2026): `0000` a `0002` aplicadas, RLS ligado nas 9 tabelas, nenhuma política. |
| P3 | Escolher onde publicar o servidor. Sugestão: Vercel, que também roda o cron que evita a pausa do Supabase. | **Preparado para a Vercel** (`vercel.json` e `api/index.ts`, 30/11/2026). Publicado pelo desenvolvedor; a busca dava 404 com a função catch-all e foi corrigida com rewrite. Falta conferir a correção publicada e rodar o SMK-04. |

## Decisões

Respondidas pelo desenvolvedor. Depois da Tarefa 01, mudar qualquer uma delas exige alterar o plano de testes.

| # | Questão | Decisão |
| --- | --- | --- |
| D1 | Proteger o acesso à aplicação? | **Não.** Sem login nem senha. O risco foi apresentado e aceito. |
| D2 | A quantidade da oferta é desejada ou disponível? | **Disponível.** O campo muda de "Quero" para "Disponível" e é usado na cobertura. |
| D3 | Onde mostrar a diferença de preço (RF-16)? | **Valor e percentual juntos**, na matriz. |
| D4 | Como ler `12.50`? | O último separador seguido de 1 ou 2 dígitos é o decimal: `12.50` = R$ 12,50 e `1.234` = R$ 1.234,00. |
| D5 | Linhas não resolvidas na importação (RF-08)? | Salvar só com todas resolvidas, sem versão pré-selecionada. |
| D6 | Como a aplicação recebe o link da planilha? | ~~Gaveta de configuração, com o link salvo em `localStorage`.~~ **Retirada por D8**: o banco é fixo no servidor, então não há link a informar. |
| D7 | Frete vazio e carta sem referência? | Frete vazio soma 0 e aparece como "—". Carta sem referência sai dos dois lados de "contra a referência". |
| D8 | Onde ficam os dados? | **Postgres no Supabase, com Drizzle** (05/11/2026). Substitui a planilha com Apps Script. Removeu UT-30, UT-49, UT-50, UT-52, UT-54, UT-55, UT-57, E2E-41, E2E-42 e E2E-43. |

## Conflitos entre as skills e a spec

A spec vence em todos. As skills não foram alteradas, então **cada tarefa deve aplicar esta tabela ao usá-las**.

| # | As skills dizem | A spec diz | Onde aparece | O que vale aqui |
| --- | --- | --- | --- | --- |
| 1 | Persistência em IndexedDB com Dexie, `useLiveQuery`, `fake-indexeddb`, inspecionar IndexedDB | Postgres no Supabase com Drizzle (RNF-08) | `client-data-layer`, `pwa-frontend`, `project-code-review`, `test-developer`, `test-driven-development`, `systematic-debugging` | `src/lib/db`, PGlite nos testes. Sem Dexie. |
| 2 | App 100% client-side, sem servidor, sem API e sem ORM. `fetch` de negócio é violação | Servidor obrigatório, com ORM (RNF-02, RNF-08, decisão 7) | `client-data-layer:6`, `pwa-frontend:15` e `:72` | Rotas de servidor e Drizzle fazem parte da arquitetura. |
| 3 | App 100% local, sincronização exige reabrir o escopo | Sincroniza pelo banco (decisão 1) | `brainstorming:25` | Sincronização está no escopo. |
| 4 | Stitch (DuoFinance) é a fonte visual, consulta obrigatória | `design/index.html` é a referência | `project-planner`, `pwa-frontend`, `task-planner`, `writing-plans`, `project-code-review`, `verification-before-completion`, `test-developer`, `brainstorming`, `systematic-debugging`, `session-continuity` | Sem Stitch. O projeto DuoFinance não foi consultado. Conferir contra o protótipo. |
| 5 | PWA instalável, service worker, app shell offline | Não pedido. RNF-04 só cobre a API Lorcast fora do ar | `project-planner:73` e `:80`, `pwa-frontend:78`, `project-code-review:100`, `systematic-debugging:27` | Sem PWA. |
| 6 | Paleta e tokens em Tailwind, Zustand para estado global | Temas e tintas do protótipo (RF-26) | `pwa-frontend`, `project-code-review:68` | Tailwind sim (pedido do desenvolvedor em 05/11/2026), mas com os tokens do protótipo, nunca a paleta das skills. Sem Zustand. |
| 7 | Modelo `MonthEntry` e `CardPurchase`, parcelas, equalização, RN05, "casal usuário", `spec.md` seção 3 = paleta e seção 4 = modelo | Domínio de cartas. Seção 3 = RNF, seção 4 = fora do escopo, modelo em `modelo-planilha.xlsx` | `test-developer:14`, `client-data-layer`, `systematic-debugging`, `user-documentation`, `task-planner:57` | Vocabulário e modelo deste projeto. O limite de 80% vale para `src/lib/**`. |
| 8 | `project-planner` escreve `docs/spec.md` a partir de um PDF | A spec já existe | `project-planner` passos 1 e 4 | A spec não foi reescrita. |
| 9 | Proibido `unknown` | Dados externos precisam ser validados (Lorcast, requisições) | `test-developer:14`, `verification-before-completion` | `unknown` é permitido só na entrada de dados externos, antes da validação. `any` continua proibido. |

`design-taste-frontend` e `grilling` não citam o projeto financeiro. A primeira é voltada a criar direção visual, e aqui o protótipo já a define, por isso só se aplica se o desenvolvedor pedir.
