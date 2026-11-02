---
name: verification-before-completion
description: Use antes de declarar uma tarefa de .claude/tasks/ como concluída, corrigida ou pronta para revisão — antes de sugerir commit.
---

# Verification Gate (Financial Planning PWA — SDD Autônomo)

## Overview

A verificação acontece em dois níveis, mas — diferente do `rental-management` — o nível de
passo é **autoverificado pelo próprio agente durante a execução autônoma** (ver
`writing-plans`), não requer aprovação humana a cada passo. A aprovação humana concentra-se no
gate final da tarefa.

## 1. Verificação por Passo (automática, durante a execução)

Já coberta pela skill `writing-plans` — teste do passo + build + lint. Não repetir aqui; apenas
seguir marcando `[x]` no `development-plan.md`.

## 2. Verificação Final da Tarefa (o Gate Humano)

SOMENTE quando todos os passos do `development-plan.md` estiverem `[x]`:

- [ ] **Testes-alvo completos**: rodar especificamente todos os `UT-xx`/`E2E-xx` listados no
      `spec.md`/`development-plan.md` da tarefa e confirmar 100% verdes.
      `npx vitest run` (arquivos relevantes) + `npx playwright test` (specs relevantes, ambos
      projetos `mobile` e `desktop` quando aplicável).
- [ ] **Suíte completa sem regressão**: `npx vitest run` e `npx playwright test` no projeto
      inteiro — zero regressão em tarefas anteriores.
- [ ] **Cobertura**: `npx vitest run --coverage` — `src/lib/calc/**` continua ≥ 80% (RN05).
- [ ] **Build de produção**: `npm run build` — sucesso (exit 0).
- [ ] **Lint**: `npm run lint` — zero erros.
- [ ] **Tipagem**: `.\node_modules\.bin\tsc --noEmit` sem erros; sem `any`/`unknown`.
- [ ] **Integridade dos testes (crítico)**: `git diff -- tests/ e2e/ '*.test.ts' '*.spec.ts'`
      deve estar **vazio**. Se qualquer teste foi alterado durante a implementação desta tarefa
      (fora da Task 01), a tarefa **falha a verificação** — reverta a alteração do teste e
      corrija a implementação, não o contrário.
- [ ] **Paridade Mobile/Desktop**: confirmar que os testes E2E relevantes rodaram nos dois
      projetos de viewport quando o `test-plan.md` exige ambos.
- [ ] **Dinheiro em centavos**: revisão rápida por `parseFloat`/valores decimais soltos em
      `src/lib/calc/` — não deveria haver nenhum.
- [ ] **Fidelidade visual (tarefas com camada `ui`)**: cada tela/componente implementado
      confere com a tela correspondente no Stitch (`mcp__Stitch__get_screen`, projeto
      `projects/10364006289818102992`, DuoFinance) — cores, tipografia e layout batem com o
      `designMd` vigente.
- [ ] **Atualizar `.claude/tasks/README.md`**: status da tarefa para `concluída`.
- [ ] **Sugestão de commit**: mensagem concisa em inglês (ex.:
      `feat(installments): inject parceled purchases into monthly entries`). **Não commitar
      automaticamente.**

## Restrições Cruciais
- **Sem `any`/`unknown`**: verificação falha se existirem.
- **Sem commit automático**: o desenvolvedor decide quando commitar.
- **Sem edição de teste para "destravar" a tarefa**: qualquer falha de teste é tratada como bug
  na implementação até prova em contrário, nunca como "o teste está desatualizado" — essa
  conclusão só pode vir do desenvolvedor.
- **Sem exclusão de arquivo sem permissão explícita.**
- **Modo autônomo**: o agente tem permissão para editar arquivos de produção livremente durante
  a tarefa, mas o gate final sempre para para aprovação humana antes de considerar a tarefa
  "pronta para merge".
