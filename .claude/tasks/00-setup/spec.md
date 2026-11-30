# Tarefa 00: Setup

**Objetivo.** Deixar o projeto pronto para receber a suíte de testes, com um Postgres de teste local que roda sem Docker.

**Entra**
- Vite + React + TypeScript estrito, Tailwind v4, oxlint, Vitest e Playwright (projetos `mobile` 390 x 800 e `desktop` 1280 x 800). Dependências instaladas com `yarn`.
- Hono para as rotas `/api/*`, servido dentro do Vite por `@hono/vite-dev-server`: `yarn dev` sobe aplicação e API na mesma porta.
- Drizzle: `drizzle-orm`, `postgres` (driver), `drizzle-kit` e `drizzle.config.ts`. Para testes: `@electric-sql/pglite` e `@electric-sql/pglite-socket`.
- CSS do protótipo em `src/index.css`, na camada `base`, com os tokens expostos ao Tailwind por `@theme inline`.
- `.gitignore` com `.env*`, `node_modules`, `dist`, e `.env.example` só com `DATABASE_URL`.
- `e2e/db-server.mjs` (PGlite exposto em `localhost` pelo protocolo do Postgres) e `e2e/fixtures/seed.ts`, com o exemplo do protótipo e ids reais.
- Bloqueio no `playwright.config.ts` para banco que não seja `localhost`.

**Não entra.** Telas, regras de negócio, schema das tabelas (Tarefa 03), Zustand, Dexie, PWA.

**Testes.** Nenhum. Pronto quando `yarn build`, `yarn lint`, `yarn test` e `npx playwright test --list --pass-with-no-tests` terminam sem erro.

**Arquivos.** `package.json`, `tsconfig*.json`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `drizzle.config.ts`, `.oxlintrc.json`, `.gitignore`, `.env.example`, `index.html`, `src/{main,App}.tsx`, `src/index.css`, `server/app.ts`, `e2e/db-server.mjs`, `e2e/fixtures/seed.ts`.

## Resultado (05/11/2026)

**Concluída.** Build, lint, Vitest e listagem do Playwright sem erro. `yarn dev` serve a aplicação, `/api/saude` responde `{ok:true}`, rotas como `/lista/rubi` devolvem a aplicação, e `/api/inexistente` dá 404. A página renderiza com os tokens do protótipo: fundo `#000`, `h1` Inter 20px 600 e `--muted` `#b4b4b4`.

**Verificação do banco de teste: aprovada.** O driver `postgres` (`prepare: false`) conectou no `pglite-socket` e:
- o `CHECK` recusou o valor negativo (código 23514), e a transação desfez a linha inserida antes dele;
- os acentos ("Bazar do Capitão") voltaram intactos;
- 5 consultas em paralelo, por um pool de 3 conexões, terminaram sem erro, em 28 ms no total.

O plano B com Docker não é necessário.
