# Tarefa 06: Busca e importação

**Objetivo.** Adicionar cartas pela busca Lorcast e por texto colado, com revisão linha a linha.

**Entra.** `GET /api/cartas/busca` com cache de 24 h, diálogo de busca com destino (deck, lista, pacote), erro com "tentar de novo", importação sequencial, revisão com os estados da spec, salvamento em um único lote.

**Não entra.** Telas de pacote, entregues na Tarefa 08.

**Testes.** CT-14 a CT-15, UT-24 a UT-27, UT-48, E2E-06 a E2E-10, E2E-30.

**Atenção.** A revisão segue a spec, não o protótipo (D5). Sem destino, não se mostra "adicionada" (E2E-08).

**Arquivos prováveis.** `src/lib/import/{linhas,resolver,fila}.ts`, `server/rotas/cartas.ts`, `src/components/{DialogoBusca,DialogoImportar}.tsx`.

**Resultado (29/11/2026).**
- Feito: `src/lib/import/index.ts` (leitura das linhas, classificação, `podeSalvar`, `buscarEmSequencia`, cliente da busca); `server/lorcast.ts` (chamada à Lorcast e conversão validada) e a rota `GET /api/cartas/busca` em `server/app.ts`; `DialogoBusca` e `DialogoImportar`; `src/lib/destinos.ts` (grupos de destino, compartilhados pela busca e pela importação). As ações `adicionarCarta` e `importar` estão em `src/lib/dados/acoes.ts`, cada uma num único lote.
- Desvio dos arquivos prováveis: a lógica ficou num arquivo só (`index.ts`), porque os testes importam de `src/lib/import/index.ts`. A rota ficou inline em `server/app.ts` (como na Tarefa 03), e a conversão da Lorcast em `server/lorcast.ts`.
- Passam: UT-24 a UT-27; UT-48; CT-14 e CT-15; E2E-06 a E2E-10 e E2E-30 (22 casos, celular e desktop).
- Ajuste em `opsImportacao`: a assinatura do UT-40 (`{ nova }`, que cria a lista) foi mantida. Para lista existente, a importação passa `existente: true` e soma à quantidade que a lista já tem, regravando só os itens tocados.
- Ajuste na revisão: "Descartar" só aparece em linhas sem resposta (não encontrada, falha, quantidade inválida), para ficar único por linha (CT-15). Linha ambígua escolhida mostra "escolhida". Quantidade zero é "quantidade inválida" e nunca é importada.
- Fora desta tarefa: pacote como destino da importação (a spec não pede); a exportação e a imagem por `/api/imagem` (Tarefa 10); o botão "Criar lista" continua desabilitado (Tarefa 09).
