# Supabase: configuração do banco (P1 e P2)

O app usa só o Postgres do Supabase, pelo servidor. O navegador nunca fala com o Supabase (RNF-09).

## P1. Criar o projeto

1. No painel do Supabase, crie um projeto na região **sa-east-1** (São Paulo).
2. Antes de criar, confira se há vaga entre os dois projetos ativos do plano gratuito. Os seus outros projetos não podem ser afetados.
3. Em **Project Settings → Database**, copie a URL do **pooler de transação** (porta **6543**).
4. Em `.env.local` (copiado de `.env.example`), preencha:

   ```
   DATABASE_URL=postgresql://postgres.<ref>:<senha>@aws-0-sa-east-1.pooler.supabase.com:6543/postgres
   ```

   Nunca use o prefixo `VITE_` nessa variável. Ela fica só no servidor.

## P2. Aplicar as migrações

As migrações ficam em `drizzle/`: a `0000` cria as 9 tabelas, a `0001` liga o RLS nelas, sem políticas, e a `0002` adiciona a coluna `seq` (ordem de criação) em listas, itens, vendedores, ofertas, pacotes e pacote_itens.

Para aplicar, use `yarn db:migrate`. O `drizzle-kit migrate` precisa de uma conexão de sessão ou direta, não do pooler de transação. Por isso, para esse comando, troque a porta da URL para **5432** (pooler de sessão). Depois de aplicar, volte a porta **6543** em `.env.local`.

Depois de aplicar, confira no painel do Supabase, em **Table Editor**, que as 9 tabelas aparecem com o cadeado de RLS ligado.

Para checar sozinho, com a chave pública (anon), rode `yarn test:smoke` com `SMOKE_*` preenchido (SMK-03). A chave anon não pode ler nem gravar nenhuma tabela.

## Verificação com o banco real

`scripts/smoke.mjs` roda contra o Supabase real (SMK-01 a SMK-04). Cada gravação acontece em uma transação que é desfeita no fim, então o banco termina como começou. O script recusa `localhost`.

## Se algo der errado

- `password authentication failed`: a senha da URL está errada ou não foi codificada. Caracteres como `@` e `#` precisam de escape.
- `Tenant or user not found`: a URL é de outro projeto, ou a região está errada.
- `prepared statement` ou erro de pooler: confira que `prepare: false` está em `server/db/cliente.ts` e que a porta da aplicação é a 6543.
