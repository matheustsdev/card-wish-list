---
name: client-data-layer
description: >
  Especialista na camada de lógica de negócio e persistência 100% client-side (IndexedDB via
  Dexie). Use para criar/atualizar funções de cálculo financeiro, schema Dexie e repositórios.
  Substitui a skill clean-backend do rental-management — não existe servidor, API ou Prisma
  neste projeto.
---

# Client Data Layer Skill (Financial Planning)

Este projeto **não tem backend**. O que no `rental-management` seria Clean Architecture com
Prisma/API Routes, aqui vira duas camadas puramente client-side, ambas dentro de `src/lib/`:

1. **`src/lib/calc/`** — funções puras de cálculo financeiro (equalização, injeção de parcelas,
   projeções, formatação). Zero I/O, zero React, 100% testável em isolamento (Vitest). É aqui
   que mora a cobertura de 80%+ exigida (RN05).
2. **`src/lib/db/`** — schema Dexie e repositórios (funções que leem/escrevem no IndexedDB).
   Único lugar onde `db.table(...)` é chamado diretamente.

## Regras Estritas

1. **Separação de responsabilidades**:
   - **`src/lib/calc/`**: funções puras, sem `await db...`, sem `import` de Dexie. Recebem
     dados já carregados e retornam resultado — testáveis sem mock nenhum.
   - **`src/lib/db/repositories/`**: único lugar que importa `db` (Dexie). Orquestra: busca
     dados → chama função pura de `calc/` → persiste resultado, quando aplicável.
   - **Componentes React**: nunca chamam `calc/` ou `db/` diretamente com lógica adicional —
     apenas orquestram chamadas e exibem resultado.
2. **Dinheiro em centavos, sempre inteiro**: nenhuma função de `calc/` aceita ou retorna `float`
   de reais. Conversão para exibição (`R$ 1.234,56`) só acontece em `currency.ts`, na borda com
   a UI.
3. **Funções puras e determinísticas**: dada a mesma entrada, mesma saída — sem `Date.now()`
   implícito dentro de `calc/` (se a função precisa de "hoje", receba como parâmetro).
4. **Idempotência na injeção de parcelas**: toda função que regenera `MonthEntry[]` a partir de
   um `CardPurchase` deve poder ser chamada repetidamente sem duplicar dados — sempre remove
   entradas antigas (`sourcePurchaseId === purchase.id`) antes de reinserir.
5. **Repositórios com contrato estável**: cada repositório expõe funções nomeadas por operação
   (`getEntriesForMonth`, `upsertEntry`, `deleteEntry`, `upsertCardPurchase`,
   `deleteCardPurchase`) — nunca vazar o `Dexie.Table` cru para fora de `src/lib/db/`.
2. **Erro de negócio ≠ exceção não tratada**: operações que podem falhar por regra de negócio
   (ex.: excluir uma compra com parcelas já pagas manualmente ajustadas) devem retornar um
   resultado tipado (`{ ok: false, reason: string }`) em vez de lançar exceção genérica, para a
   UI poder reagir sem `try/catch` genérico.
6. **Code Style**: comentários em inglês; use sempre o atalho `@/` para `src/`.
7. **JSDoc**: funções de `calc/` documentadas com `@description`, `@param`, `@returns` — cada
   tag em uma linha.
8. **Quality Gate obrigatório ao final de cada passo**:
   1. `npm run lint` — bloqueante.
   2. `npm run build` — bloqueante.
   3. `npx vitest run --testPathPattern="<arquivos relacionados>"` — se um teste existente em
      `docs/test-plan.md` falhar, pare e avalie se é regressão real (não edite o teste).
9. **Nunca tocar em `e2e/` ou `*.test.ts` existentes** ao implementar — apenas em `src/lib/`.
10. **Espaçamento por propósito**: separar com linha em branco validação → cálculo → persistência
    → efeito colateral, mesmo padrão do `rental-management`.

## Workflow

1. **Definir/atualizar schema**: se necessário, ajuste `src/lib/db/schema.ts` (Dexie version
   bump se mudar estrutura de tabela existente — Dexie exige migração explícita de versão).
2. **Implementar função pura em `calc/`**: cubra exatamente o comportamento descrito pelo(s)
   `UT-xx` alvo da tarefa em `docs/test-plan.md`.
3. **Implementar/atualizar repositório em `db/repositories/`**: orquestra `calc/` + Dexie.
4. **Expor para a UI**: via hook (`useLiveQuery` direto no componente para leitura, chamada
   direta ao repositório para escrita) — ver skill `pwa-frontend`.
5. **Rodar os testes do ID alvo** e confirmar GREEN.
6. **Marcar o passo como concluído** no `development-plan.md` da tarefa (ver skill
   `writing-plans`) e seguir para o próximo, sem pausa manual salvo bloqueio real.

## Referências

- [Padrões de Código](references/patterns.md): templates de função de cálculo pura, repositório
  Dexie e schema versionado.
