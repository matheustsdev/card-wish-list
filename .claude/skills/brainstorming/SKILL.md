---
name: brainstorming
description: "Use antes de qualquer trabalho criativo em nível de PRODUTO — definir ou revisar módulos, fluxos de usuário ou regras de negócio que ainda não estão em docs/spec.md ou docs/test-plan.md. Não use para decidir detalhes de implementação de uma tarefa já planejada (isso é o task-planner)."
---

# Brainstorming Ideias em Especificação (Financial Planning PWA)

Ajuda a transformar uma ideia vaga ou uma mudança de escopo em uma atualização formal e
aprovada de `docs/spec.md` e/ou `docs/test-plan.md`.

## Quando usar

- O desenvolvedor propõe um módulo/fluxo novo, não coberto pelo PDF original.
- Uma regra de negócio existente precisa mudar (ex.: forma de arredondamento da divisão 50/50).
- Uma decisão técnica travada em `docs/spec.md` precisa ser reaberta.

Se a ideia já está coberta por `docs/spec.md` + `docs/test-plan.md` e só falta detalhar
implementação de uma tarefa específica, use a skill `task-planner` diretamente — não repita o
brainstorming.

## Alinhamento com o Projeto

Toda proposta deve respeitar:
1. **Client-side only**: nenhuma proposta pode introduzir necessidade de backend/servidor com
   estado — o app é 100% local (IndexedDB/localStorage). Se uma ideia exigir sincronização
   entre dispositivos, isso é uma mudança arquitetural maior e deve ser explicitamente
   sinalizada como tal antes de prosseguir.
2. **Design system é o do Stitch**: projeto `projects/10364006289818102992` (DuoFinance), MCP
   `Stitch`. A paleta em `docs/spec.md` seção 3 é uma transcrição dele, não a fonte original.
   Qualquer fluxo/tela nova proposta aqui deve nascer como tela no Stitch (`get_project`/
   `list_screens` para ver o que já existe; `generate_screen_from_text` + `apply_design_system`
   para propor uma nova, sempre reaproveitando o design system existente do projeto) antes de
   virar seção em `docs/spec.md`. Nenhuma nova cor fora do que o Stitch já define, sem aprovação
   explícita do desenvolvedor.
3. **Mobile-first com paridade Desktop**: toda proposta de UI deve funcionar em ambos.
4. **Centavos como inteiros**: qualquer novo cálculo financeiro deve operar em centavos
   inteiros, nunca `float` de reais.
5. **Testes são fonte de verdade**: qualquer ideia nova implica **novos** IDs de teste em
   `docs/test-plan.md` — nunca reescrever ou remover um ID existente para "caber" a ideia nova.

## Checklist

1. **Explorar contexto atual** — leia `docs/spec.md`, `docs/test-plan.md`, a lista de tarefas em
   `.claude/tasks/README.md` e, se a ideia envolve qualquer tela/fluxo visual, o estado atual do
   projeto no Stitch (`mcp__Stitch__get_project`/`list_screens` em
   `projects/10364006289818102992`) antes de propor algo.
2. **Perguntar uma coisa de cada vez** — entenda propósito, restrições e critério de sucesso.
3. **Propor 2-3 abordagens** com trade-offs (complexidade vs. agilidade vs. fidelidade à
   planilha original que o app substitui). Peça a preferência do desenvolvedor.
4. **Apresentar o design em seções**, pedindo aprovação a cada seção.
5. **Atualizar `docs/spec.md`** com a decisão (nova seção de módulo, ou ajuste de regra
   existente, claramente marcado como aditivo).
6. **Atualizar `docs/test-plan.md`** com os novos IDs de teste (`UT-xx`/`E2E-xx` seguindo a
   numeração existente, nunca renumerando os já existentes).
7. **Auto-revisão da spec** — verificar se não introduz contradição com regras de negócio já
   implementadas (uma spec nova é sempre aditiva; mudanças em regra existente exigem
   confirmação explícita do desenvolvedor, nunca presumidas).
8. **Transição para implementação** — se a ideia vira uma nova tarefa, invoque a skill
   `task-planner` para gerar o pacote em `.claude/tasks/`; adicione a entrada correspondente em
   `.claude/tasks/README.md`.

## Fluxo SDD Visual

```mermaid
graph TD
    A[Ideia / Mudança de escopo] --> B[Brainstorming]
    B --> C[docs/spec.md atualizado]
    C --> D[docs/test-plan.md atualizado]
    D --> E[task-planner cria pacote de tarefa]
    E --> F[Implementação autônoma]
```

## Princípios-Chave
- **Uma pergunta por vez.**
- **YAGNI implacável** — este é um app para duas pessoas, não uma plataforma multi-tenant.
- **Spec e testes são aditivos por padrão.**
- **Sem backend. Sempre.**
