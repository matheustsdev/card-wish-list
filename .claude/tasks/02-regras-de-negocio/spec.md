# Tarefa 02: Regras de negócio

**Objetivo.** Funções puras de cálculo, portadas do protótipo com as correções da spec.

**Entra.** Falta, resumos, filtros, obtidas, quantidade, soma de carta repetida, origens de lista (`listSources`), ofertas, referência com data, diferença, totais do pacote, cobertura, mais barato, `parse` e formatação de valores. Os tipos do modelo, com os nomes das colunas de `modelo-planilha.xlsx`.

**Não entra.** Rede, React, banco.

**Testes.** UT-01 a UT-23.

**Atenção.** `parse` muda em relação ao protótipo (D4), e a conta "contra a referência" também (D7).

**Arquivos prováveis.** `src/lib/calc/{tipos,resumo,lista,oferta,referencia,pacote,dinheiro}.ts`.

**Resultado (09/11/2026).** Implementado em `src/lib/calc/index.ts` e `src/lib/formato.ts`. Um arquivo só para as regras: os tipos já vêm de `src/lib/modelo.ts`, e os testes importam de `calc/index.ts`. UT-01 a UT-23 passam (75 testes). Lint e `tsc -b` limpos. Cobertura de `calc` em 100% das linhas e 96% dos ramos.

**Dependência adicionada.** `@vitest/coverage-v8@5.1.0`, dev. A meta de cobertura de 80% em `src/lib/**` estava declarada no `vitest.config.ts`, mas o provedor não estava instalado.
