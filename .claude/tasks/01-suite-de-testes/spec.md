# Tarefa 01: Suíte de testes

**Objetivo.** Transformar todo o `docs/test-plan.md` em código, antes de qualquer implementação.

**Entra**
- Um teste por ID, com o ID no comentário e no título.
- Testes de banco no PGlite em memória, aplicando as migrações de `drizzle/`. Como o schema só nasce na Tarefa 03, esses testes falham até lá.
- `scripts/smoke.mjs` com os SMK, recusando rodar sem `SMOKE_DATABASE_URL`, e fazendo toda gravação dentro de uma transação desfeita no fim.
- Testes de exibição (CT-xx) com Testing Library no jsdom, renderizando a aplicação inteira com o servidor simulado de `src/test/servidor-falso.ts`.
- Testes E2E com Playwright nos projetos `mobile` e `desktop`, com as fixtures de `e2e/apoio.ts` e `e2e/fixtures/`.
- Os contratos da seção abaixo, que os testes fixam antes de qualquer implementação.

**Não entra.** Código de produção. Testes sem ID no plano.

**Testes.** Todos os IDs de UT, CT, E2E e SMK. Cada um deve falhar pelo motivo certo, ou estar marcado como `todo`. Nenhum pode passar por acidente. Depois desta tarefa, os testes ficam congelados.

**Antes de começar.** Liberação do desenvolvedor. As decisões D1 a D8 já foram respondidas.

**Arquivos prováveis.** `src/lib/**/__tests__/*.test.ts`, `server/**/__tests__/*.test.ts`, `src/__tests__/*.test.tsx`, `src/test/`, `e2e/*.spec.ts`, `e2e/apoio.ts`, `e2e/fixtures/`, `scripts/smoke.mjs`.

## Contratos fixados pelos testes

Os testes importam estes nomes. A implementação deve exportá-los exatamente assim.

- `src/lib/modelo.ts`: `Dados`, `Operacao` (`upsert` ou `excluir`), `TABELAS`, `CHAVES`.
- `src/lib/calc/index.ts`: `falta`, `resumo`, `contarFiltros`, `filtrar`, `marcarObtidas`, `alterarQuantidade`, `adicionarCarta`, `origensDoDeck`, `origemPadrao`, `criarListaDoDeck`, `registrarOferta`, `definirReferencia`, `diferenca`, `compararPacote`.
- `src/lib/formato.ts`: `lerValor`, `formatarReais`, `valorDeCampo`, `formatarData`.
- `src/lib/import/index.ts`: `lerLinhas`, `classificar`, `podeSalvar`, `buscarEmSequencia`, tipo `LinhaRevisao`.
- `src/lib/exportar/layout.ts`: `COLUNAS`, `ajustarColunas`, `calcularLayout`.
- `src/lib/dados/fila.ts`: `criarFila(enviar)`, com `adicionar(ops, { desfazer?, refazer? })`, `aguardar()`, `erro()` e `tentarDeNovo()`.
- `src/lib/dados/operacoes.ts`: `opsAdicionarCarta`, `opsApagarLista`, `opsApagarVendedor`, `opsApagarPacote`, `opsImportacao`.
- `server/app.ts`: `criarApp({ db? })`, com as rotas `/api/saude`, `/api/dados`, `/api/gravar`, `/api/cartas/busca` e `/api/imagem`.
- `server/db/schema.ts`, `server/db/ler.ts` (`lerDados(db)`) e `server/db/operacoes.ts` (`aplicarLote(db, ops)`).
- Marcação na tela: carta com `data-estado` (`nenhuma`, `parcial`, `completa`, `want`); carregamento em `role="status"` com "Carregando"; erro em `role="alert"` com "Tentar de novo"; exclusão confirmada em `role="alertdialog"`, citando o nome; resultados da busca são `listitem`; prévia da exportação é um `canvas` com nome "Prévia da imagem".

## Resultado (06/11/2026)

**Concluída, com uma ressalva.** A suíte está escrita e congelada. Verificação:

- **Unitários (UT):** os arquivos de regra, importação, exportação, fila, banco e servidor não carregam, com `Cannot find module`, porque os módulos ainda não existem. É a falha esperada.
- **Exibição (CT):** 108 verificações falham por elemento ausente na tela, por exemplo `Unable to find role="heading" and name "Rubi e Ametista"`. É a falha esperada.
- **Ponta a ponta (E2E):** a amostra de 7 testes (E2E-01, 12, 17, 21, 26, 37) falha antes de chegar à tela, com `relation "cartas" does not exist`. As migrações só nascem na Tarefa 03. **Ressalva:** os textos e botões dos E2E só serão checados de fato quando o schema existir. Os CT já cobrem essas asserções de tela.
- **Ajuste de infraestrutura:** o Vite passou a escutar em `127.0.0.1`. No Windows com Node 24 ele escutava só em `::1`, e o Playwright não conseguia checar a URL.

