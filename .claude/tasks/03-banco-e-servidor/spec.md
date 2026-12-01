# Tarefa 03: Banco e servidor

**Objetivo.** Ler e gravar no Postgres do Supabase com Drizzle, com a conexão só no servidor.

**Entra**
- `server/db/schema.ts`: as 9 tabelas com as colunas de `modelo-planilha.xlsx`. Centavos em `integer` com `CHECK >= 0`, `alterado_em` em `timestamptz`, `numero` em `text`.
- Chaves estrangeiras: `ON DELETE CASCADE` de lista para itens, de vendedor para ofertas e fretes, de pacote para itens e fretes. `origem_lista_id` com `ON DELETE SET NULL`. `cartas` com `RESTRICT`.
- Migrações geradas pelo `drizzle-kit` em `drizzle/`, mais uma migração SQL que liga o RLS nas 9 tabelas, sem políticas.
- `server/db/cliente.ts`: driver `postgres` com `prepare: false` (exigido pelo pooler de transação do Supabase) e `max: 1` por instância serverless.
- `GET /api/dados`: lê as 9 tabelas e devolve o modelo, com `no-store`.
- `POST /api/gravar`: valida o lote e aplica tudo em uma `db.transaction`.
- Instruções de P2 em `docs/supabase.md`.

**Não entra.** Telas, login (D1). Rotas de busca e imagem. Supabase Auth, Storage, Realtime e `supabase-js`.

**Testes.** UT-31 a UT-40, UT-43, UT-44, UT-45, UT-51, UT-53, UT-56, E2E-38, SMK-01, SMK-02, SMK-03.

**Atenção**
- A conexão usa o usuário `postgres`, que ignora o RLS. O RLS existe para fechar a API REST que o Supabase expõe com a chave `anon`, não para proteger o servidor.
- As cascatas ficam no banco, não no código. O servidor só envia a exclusão da linha principal.
- `DATABASE_URL` nunca leva o prefixo `VITE_`. Erros do Postgres não voltam crus ao navegador, porque podem citar o host.
- SMK só depois de P2, e sempre com a transação desfeita no fim.

**Arquivos prováveis.** `server/db/{schema,cliente,ler,operacoes}.ts`, `drizzle/*.sql`, `server/rotas/dados.ts`, `server/rotas/gravar.ts`, `docs/supabase.md`.

**Resultado (09/11/2026).**
- Feito: `server/db/{schema,cliente,ler,operacoes,validar}.ts`, `server/app.ts` (`criarApp`, com as rotas `/api/dados` e `/api/gravar` no mesmo arquivo, sem `server/rotas/`), `src/lib/dados/operacoes.ts` (os 5 `ops*`, que os UT-36 a UT-40 exigem), `formatarData` em `src/lib/formato.ts`, migrações `drizzle/0000_schema_inicial.sql` e `drizzle/0001_rls_sem_politicas.sql`, e `docs/supabase.md`.
- Passam: `server/db/__tests__/banco.test.ts` (87 testes: UT-31 a UT-40, UT-45, UT-51, UT-53) e as rotas UT-43, UT-44, UT-45 e UT-56 de `server/__tests__/rotas.test.ts`.
- Ainda falham, de propósito: UT-46 a UT-48 (busca e imagem, Tarefas 06 e 10) e `fila.test.ts` (UT-41 e UT-42, a fila de gravação, fora desta tarefa).
- SMK-01 e SMK-02 passam no Supabase real (30/11/2026): 9 tabelas lidas pelo pooler em 1,4 s; lote gravado, lido e desfeito em 1,7 s. SMK-03 passa: a chave anon (papel conferido no JWT) não grava (nenhuma linha `smoke_anon` no banco) e não lê nada. Com o banco vazio, a leitura não prova o RLS sozinha; quem prova é a checagem de RLS ligado nas 9 tabelas sem políticas. E2E-38 só checa a tela, que chega nas tarefas seguintes.
- Validação do lote: `server/db/validar.ts` tem uma lista fechada de tabelas e colunas. Erros de validação voltam com 400, e qualquer falha do banco volta com 503 genérico, sem a mensagem do Postgres (RNF-09).
