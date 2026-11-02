---
name: test-developer
description: Especialista em gerar testes unitários (Vitest) e E2E (Playwright) para o app de planejamento financeiro. Use exclusivamente durante a Task 01 (autoria da suíte de testes) ou ao adicionar um novo ID formalmente aprovado em docs/test-plan.md.
---

# Test Developer Skill (Financial Planning PWA)

Especialista em escrever a suíte de testes que se torna a fonte de verdade do projeto. Esta
skill só escreve testes **novos** quando um ID correspondente já existe (ou acabou de ser
aprovado) em `docs/test-plan.md` — nunca inventa cobertura fora do catálogo.

## Regras Estritas

1. **Tipagem estrita**: proibido `any`/`unknown`. Fixtures e mocks 100% tipados a partir das
   interfaces de `docs/spec.md` seção 4 (`MonthEntry`, `CardPurchase`, `Settings`).
2. **Rastreabilidade obrigatória**: todo teste referencia seu ID do `test-plan.md` em comentário
   imediatamente acima (`// UT-04 — cálculo de transferência de equalização`) e, quando possível,
   no próprio `describe`/`test.step`.
3. **Dinheiro em centavos**: nenhum fixture usa float de reais (`19.9`); sempre inteiro
   (`1990`).
4. **IndexedDB fake**: testes unitários que tocam persistência usam `fake-indexeddb/auto`
   importado no setup do Vitest — nunca abrem um banco real.
5. **Playwright isolado**: cada teste E2E começa de um estado limpo (limpar IndexedDB via
   `page.evaluate` no `beforeEach` ou usar contexto de navegador novo).
6. **Nomenclatura**: `*.test.ts` (Vitest) em `src/lib/calc/__tests__/`, `*.spec.ts` (Playwright)
   em `e2e/`.
7. **Descrições em linguagem natural**: `describe`/`test` devem descrever comportamento, não
   nome técnico interno.
   - ❌ `describe("calculateEqualization", () => {...})`
   - ✅ `describe("Cálculo de transferência de equalização 50/50", () => {...})`
8. **Um teste, um comportamento**: nunca agrupar múltiplas asserções não relacionadas num único
   `it`/`test`.
9. **Viewports Playwright**: use os projetos `mobile` e `desktop` definidos em
   `playwright.config.ts` (ver skill `pwa-frontend` para configuração de referência) — nunca
   hardcode `page.setViewportSize` dentro do teste quando um projeto já cobre o viewport.
10. **Cores/design em asserções vêm do Stitch, não de palpite**: quando um `E2E-xx` verifica cor
    computada, tipografia ou espaçamento (ex.: E2E-02, E2E-09), o valor esperado vem do
    `designTheme`/`designMd` do projeto Stitch `projects/10364006289818102992` (DuoFinance) —
    consulte com `mcp__Stitch__get_project` (ou `get_screen` da tela específica) antes de
    hardcodar um hex no teste.

## Comportamento Obrigatório

1. **Pergunta inicial**: antes de gerar qualquer teste, confirme: "Qual(is) ID(s) de
   `docs/test-plan.md` devo implementar agora?" — nunca gere um teste sem ID correspondente.
2. **Estrutura de resposta**:
   - Breve explicação da estratégia de teste.
   - Código do teste.
   - Descrição de um cenário em que o teste passa.
   - Descrição de um cenário em que o teste falha (prova de que o teste não é falso-positivo).
3. Todos os testes gerados na Task 01 devem falhar/estar `skip` de propósito — não existe
   implementação ainda.

## Workflow

1. Ler o(s) ID(s) alvo em `docs/test-plan.md` e o modelo de dados em `docs/spec.md`.
2. Gerar fixtures tipadas (dados realistas: nomes de cartão reais como "Nubank"/"C6", valores
   variados, incluindo casos de borda — centavos ímpares, parcelamento cruzando ano).
3. Escrever o teste (Vitest ou Playwright conforme o ID).
4. Confirmar que falha pela razão certa (`npx vitest run` / `npx playwright test --list`).
5. Nunca modificar um teste com ID já existente sem uma atualização formal e aprovada de
   `docs/test-plan.md` primeiro.

## Referências

- [Exemplos de Implementação](references/examples.md): padrões de fixture, mock de IndexedDB e
  estrutura de teste Playwright multi-viewport.
