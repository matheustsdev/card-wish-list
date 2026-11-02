---
name: session-continuity
description: Use para criar um checkpoint quando a sessão estiver longa, quando solicitado pelo desenvolvedor, ou ao pausar uma tarefa autônoma no meio da execução.
---

# Session Continuity & Handoff (Financial Planning PWA)

## Overview
Preserva o estado de uma tarefa entre sessões diferentes (ou entre execuções autônomas
separadas), usando o checklist de `development-plan.md` como âncora de progresso.

## Quando usar
1. A sessão atinge ~20 turnos.
2. O contexto está "pesado" (respostas mais lentas).
3. O desenvolvedor pede um checkpoint.
4. Uma tarefa autônoma é interrompida (bloqueio real, ou fim de orçamento de execução) antes de
   todos os passos do `development-plan.md` estarem `[x]`.

## O Processo de Checkpoint

1. **Atualizar `development-plan.md`**: garantir que todo passo já concluído está marcado
   `[x]` — a fonte de verdade de progresso é esse arquivo, não um resumo à parte.
2. **Criar/atualizar Handoff**: `.claude/tasks/<NN-nome-tarefa>/handoff.md`.
3. **Resumir**:
   - **Objetivo da tarefa**: uma frase.
   - **Progresso**: "Passo 4/9 concluído" (contagem exata do `development-plan.md`).
   - **Testes já verdes**: quais `UT-xx`/`E2E-xx` já passam.
   - **Testes ainda vermelhos**: quais faltam.
   - **Arquivos modificados**: lista.
   - **Próxima ação**: passo exato a retomar, com arquivo e trecho de código esperado.
4. **Pausar**: informar "Checkpoint criado em `.claude/tasks/<NN>/handoff.md`. Pausando para
   preservar qualidade de contexto — pode retomar a qualquer momento invocando `task-planner`
   ou `test-driven-development` sobre esta tarefa."

## Template do Handoff

```markdown
# Session Handoff: [Nome da Tarefa]
**Data**: [Data atual]
**Status**: [ex.: Passo 4/9 concluído]

## 1. Realizado
- [Lista de passos concluídos, com [x] no development-plan.md]

## 2. Contexto Técnico
- **Arquivos modificados**: [caminhos]
- **Camada atual**: calc | db | ui
- **Tela Stitch referenciada** (se camada = ui): `projects/10364006289818102992/screens/<id>`
- **Testes verdes**: [IDs]
- **Testes ainda vermelhos**: [IDs]

## 3. Decisões / Obstáculos
- [Qualquer decisão de implementação tomada ou obstáculo encontrado]

## 4. PRÓXIMO PASSO (começar aqui)
- **Passo**: [N do development-plan.md]
- **Arquivo**: [caminho]
- **Ação**: [detalhe específico de implementação]
```
