---
name: task-planner
description: Especialista em detalhar UMA tarefa já listada em .claude/tasks/README.md em um plano de execução técnica. Use ao começar a implementar uma tarefa específica. Para a quebra inicial do projeto inteiro em tarefas, use project-planner.
---

# Task Planner Skill (Financial Planning PWA)

Transforma o `spec.md` resumido de uma tarefa (criado pelo `project-planner`) em um plano de
execução técnica detalhado, pronto para implementação **autônoma**.

## Diferenças frente ao `rental-management`

1. **Sem pausa por micro-passo**: a tarefa roda do início ao fim autonomamente. O agente só para
   o desenvolvedor ao final da tarefa (revisão de conclusão) ou diante de um bloqueio real —
   nunca a cada `replace`/edição individual.
2. **Sem `testing-plan.md` próprio**: os cenários de teste já existem, travados, em
   `docs/test-plan.md`. O plano da tarefa apenas referencia os IDs relevantes — não redefine
   critérios de teste.
3. **Sem separação formal Frontend/Backend em camadas Clean Architecture**: a separação real é
   `src/lib/calc/` (lógica pura) → `src/lib/db/` (persistência) → `src/components/`+`src/app/`
   (UI). O plano deve refletir essas três camadas quando aplicável.

## Regras

1. **Local dos artefatos**: `.claude/tasks/NN-nome-curto/`.
2. **Arquivos obrigatórios por tarefa**:
   - `spec.md`: já existe (herdado do `project-planner`); só é editado se o escopo mudar, com
     aprovação do desenvolvedor.
   - `development-plan.md`: gerado por esta skill. Requisitos técnicos, arquivos afetados,
     passos fragmentados com checkbox.
   - `user-documentation.md`: gerado via skill `user-documentation` ao final, se a tarefa expõe
     algo novo ao usuário final.
3. **Nenhuma implementação de código nesta skill** — apenas planejamento.
4. **Rastreabilidade de testes obrigatória**: toda subtarefa do plano deve citar o(s) `UT-xx`/
   `E2E-xx` de `docs/test-plan.md` que ela ajuda a satisfazer.
5. **Preservação de regras de negócio**: nada já implementado em tarefas anteriores pode ser
   contradito silenciosamente — mudança real precisa ser levantada ao desenvolvedor antes de
   entrar no plano.
6. **Listagem explícita de arquivos**: cada passo lista caminhos exatos a criar/alterar.
7. **Camadas do projeto**: ao planejar, sempre categorize cada passo em uma das três camadas —
   `calc` (lógica pura, skill `client-data-layer`), `db` (persistência, skill
   `client-data-layer`) ou `ui` (componentes/páginas, skill `pwa-frontend`).
8. **Design de referência obrigatório para passos `ui`**: nenhum passo da camada `ui` entra no
   plano sem antes checar o projeto de design no Stitch — `projects/10364006289818102992`
   (DuoFinance), MCP `Stitch`. Use `mcp__Stitch__list_screens` para localizar a tela do módulo e
   cite o `screen id` correspondente no passo. Se não houver tela para o módulo, sinalize isso
   no plano como pré-requisito (gerar a tela via `project-planner`) antes de detalhar o passo de
   UI.

## Workflow

1. **Ler `spec.md` da tarefa** e os IDs de teste referenciados em `docs/test-plan.md`.
2. **Definir passos fragmentados** cobrindo `calc` → `db` → `ui`, nessa ordem de dependência
   (a UI depende dos repositórios, que dependem das funções puras).
3. **Gerar `development-plan.md`** seguindo o formato abaixo.
4. **Gerar `user-documentation.md`** (via skill `user-documentation`) se a tarefa adiciona algo
   visível ao casal usuário do app.
5. Marcar a tarefa como `em andamento` em `.claude/tasks/README.md`.
6. Transição para `test-driven-development` para executar o plano.

## Formato do `development-plan.md`

```md
## Requisitos funcionais
- **RF01**: Descrição

## Requisitos não funcionais
- **RN01**: Descrição (referenciar RNxx de docs/spec.md quando aplicável)

## Testes-alvo (docs/test-plan.md)
- UT-08, UT-09, UT-10, UT-11, UT-12, UT-13, UT-14
- E2E-17, E2E-18, E2E-19, E2E-20

## Camada: calc (src/lib/calc/)
### [Nome da subtarefa]
- [ ] **C01**: Descrição do micro-passo.
#### Arquivos a serem alterados:
- `src/lib/calc/installments.ts`

## Camada: db (src/lib/db/)
### [Nome da subtarefa]
- [ ] **D01**: Descrição do micro-passo.
#### Arquivos a serem alterados:
- `src/lib/db/repositories/cardPurchaseRepository.ts`

## Camada: ui (src/components/, src/app/)
### [Nome da subtarefa]
**Tela Stitch**: `projects/10364006289818102992/screens/<screen-id>`
- [ ] **U01**: Descrição do micro-passo.
#### Arquivos a serem alterados:
- `src/components/cartoes/CardPurchaseForm.tsx`
```

## Referências

- [Especificação Geral](../../../docs/spec.md)
- [Plano Mestre de Testes](../../../docs/test-plan.md)
- Design: Stitch, `projects/10364006289818102992` (DuoFinance)
