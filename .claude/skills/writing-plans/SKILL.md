---
name: writing-plans
description: Use ao gerar o development-plan.md de uma tarefa (chamado pelo task-planner) e como referência de formato durante a execução autônoma.
---

# Writing Plans (Financial Planning PWA — SDD Autônomo)

## Overview

Planos de implementação fragmentados em micro-passos com checkbox, na ordem `calc → db → ui`.
Diferente do `rental-management`, a execução **não pausa após cada passo** para aprovação — os
testes de `docs/test-plan.md` já definem o "pronto" de cada passo, então a validação é
automática (o teste passa ou não passa).

**Anunciar no início**: "Usando a skill writing-plans para gerar o plano fragmentado desta
tarefa."

**Salvar em**: `.claude/tasks/<NN-nome-tarefa>/development-plan.md`

## Regras de Fragmentação

1. **Micro-passos testáveis**: cada passo corresponde a uma unidade completa e verificável (ex.:
   "implementar `generateInstallmentEntries`", depois "implementar
   `upsertCardPurchase`", depois "implementar `CardPurchaseForm`").
2. **Checkbox por passo**: `- [ ]` → `- [x]` quando o(s) teste(s) daquele passo passam. Permite
   retomar a tarefa em outra sessão exatamente de onde parou.
3. **Gate de validação automático (não humano) por passo**:
   - Rodar o(s) teste(s) específico(s) daquele passo (`npx vitest run -t "UT-xx"` ou
     `npx playwright test -g "E2E-xx"`).
   - Rodar `npm run lint` e `.\node_modules\.bin\tsc --noEmit` (ou `npm run build` em passos
     maiores).
   - Se passar: marcar `[x]` e seguir automaticamente para o próximo passo.
   - Se falhar: tentar corrigir (até 3 tentativas de causa-raiz real, nunca "forçar" o teste a
     passar alterando o próprio teste). Se persistir, parar e reportar ao desenvolvedor.
4. **Pausa humana só em dois pontos**: (a) ao final da tarefa inteira, para revisão de
   conclusão (ver `verification-before-completion`); (b) diante de um bloqueio real que exija
   decisão de negócio não coberta por `docs/spec.md`.

## Princípios de Arquitetura

- **Lógica pura primeiro**: toda regra de negócio nova nasce em `src/lib/calc/` antes de
  qualquer componente de UI existir para ela.
- **Sem `any`/`unknown`**: tipagem estrita ponta a ponta.
- **Centavos inteiros**: nenhuma etapa introduz float de reais em cálculo.
- **Mobile-first**: passos de UI descrevem primeiro o layout mobile, depois o ajuste `md:`/`lg:`
  para desktop.

## Template de Passo

````markdown
### Passo N: [Nome Descritivo]
**Camada**: calc | db | ui
**Testes-alvo**: UT-xx, E2E-xx
**Tela Stitch** (obrigatório se Camada = ui): `projects/10364006289818102992/screens/<screen-id>`
**Objetivo**: [uma frase]
**Arquivos**:
- `path/to/file.ts`

- [ ] **Implementação**:
    ```typescript
    // esboço do código a ser adicionado/alterado
    ```
- [ ] **Validação automática**:
    - [ ] `npx vitest run -t "UT-xx"` ou `npx playwright test -g "E2E-xx"`
    - [ ] `npm run build`
    - [ ] `npm run lint`
    - [ ] Sem `any`/`unknown`
````

## Checklist de Autorrevisão do Plano
- Está fragmentado o suficiente para retomar em outra sessão a qualquer passo?
- Todo passo referencia ao menos um ID de `docs/test-plan.md`?
- A ordem respeita `calc → db → ui`?
- Nenhum passo propõe editar `tests/` ou `e2e/`?
- Todo passo de camada `ui` referencia uma tela do projeto Stitch
  (`projects/10364006289818102992`, DuoFinance) — nenhum passo de UI descreve layout/cor
  "de cabeça" sem essa referência?
