# Tarefa 11: Acabamento

**Objetivo.** Validar a aplicação inteira e publicá-la.

**Entra.** Responsividade em todas as telas, acessibilidade nas 18 combinações de tema e tinta, teclado, fidelidade ao protótipo, cobertura de 80% em `src/lib/**`, suíte completa, publicação (P3), verificação com serviços reais, revisão manual com `design/canvas.html`. Um cron diário da Vercel chamando `/api/dados`, para o projeto Supabase não ser pausado por inatividade.

**Não entra.** Funcionalidades novas, PWA.

**Testes.** E2E-29, E2E-36, E2E-37, E2E-40, SMK-04.

**Atenção.** Confirmar na publicação que `DATABASE_URL` está só no servidor, sem prefixo `VITE_`, e que aponta para o pooler de transação (porta 6543).

**Arquivos prováveis.** Ajustes em `src/index.css` e nos componentes, `vercel.json`. Nenhum teste muda.

**Resultado (30/11/2026), parte local.**
- Correções de app:
  - `Dialogo.tsx`: depois do `showModal()`, o foco vai para o primeiro campo do corpo. O `autoFocus` do React rodava com o `<dialog>` fechado e o foco caía em "Fechar" (E2E-37).
  - `CartaGrade.tsx`: a etiqueta "2x" saiu de dentro do botão "Ver <carta>" e virou irmã dele no cartão, com `pointer-events: none` e acompanhando o hover. O axe acusava `label-content-name-mismatch` (E2E-36). `aria-hidden` não resolve essa regra, e pôr "2x" no nome quebra o CT-10 e o CT-17.
- Ordem depois de recarregar: a migração `drizzle/0002_ordem_de_criacao.sql` adiciona `seq` (bigint identity) em listas, itens, vendedores, ofertas, pacotes e pacote_itens. `ler.ts` ordena por ela e a remove antes de devolver. O `validar.ts` já recusa colunas fora do modelo, e o Postgres recusa gravar `seq` (`GENERATED ALWAYS`). Edições usam `on conflict do update`, então a linha mantém a posição. UT-32 e UT-51 desconsideram `seq` (aprovado). Vitest 348 de 348; E2E desktop 100 de 100 e celular 74, com 26 pulados de propósito (suíte completa de novo em 174).
- Ajustes pedidos depois da revisão (30/11/2026): os diálogos voltaram a ficar centralizados (o reset do Tailwind zera a `margin:auto` do `<dialog>`) e fecham com clique no fundo. O aviso da Lorcast virou rodapé no fim da página. A busca troca " - " por espaço antes de chamar a Lorcast, que lia "Nome - Versão" como exclusão e não encontrava nenhuma carta com versão. A revisão da importação mostra cada linha assim que a busca dela volta. A lista real de 21 cartas foi toda encontrada. Vitest 348 de 348; E2E 171 passam, com 26 pulados e o E2E-25 instável (passou ao repetir).
- Testes alterados com aprovação:
  - E2E-35 agora casa palavras inteiras (`\b`), porque "Apagar pacote" continha "pagar".
  - A cobertura deixa de contar `acoes.ts`, `contexto.tsx` e `desenhar.ts`, que só rodam no navegador (registrado em `docs/test-plan.md`).
  - IDs e critérios iguais.
- Passam: E2E-29, E2E-36 (18 de 18), E2E-37 e E2E-40. Suíte completa em celular e desktop: 174 passam e 26 são pulados de propósito (testes "só desktop" no projeto celular). Vitest 348 de 348, com 94,66% de linhas em `src/lib/**`. `yarn build`, `tsc -b` e `oxlint` limpos. Nenhum segredo do banco no `dist`.
- Preparado para a Vercel, sem publicar: `vercel.json` (build, rewrite das rotas do React e cron diário em `/api/dados`) e `api/index.ts`, que reaproveita o app Hono. Publicado pelo desenvolvedor; a primeira versão usava `api/[[...rota]].ts`, que na Vercel só recebia caminhos de um nível (`/api/cartas/busca` dava 404 e toda importação falhava). Agora um rewrite manda todo `/api/*` para `api/index.ts`.
- P1 e P2 feitas (30/11/2026): `DATABASE_URL` usa o pooler na porta 6543, sem prefixo `VITE_`. Migrações `0000` a `0002` aplicadas, RLS ligado nas 9 tabelas, sem políticas. SMK-01 a SMK-03 passam.
- Pendente com você: P3 (publicar), SMK-04 e a revisão manual com `design/canvas.html`.
