---
name: project-planner
description: Skill de nível macro/projeto inteiro. Use apenas uma vez no início (ou ao reabrir escopo grande) para transformar a especificação funcional em docs/spec.md + docs/test-plan.md + a divisão em N tarefas sob .claude/tasks/. Para planejar UMA tarefa específica já existente na lista, use task-planner.
---

# Project Planner Skill (Financial Planning PWA)

Responsável pela fase 0 do projeto: transformar a especificação funcional recebida em três
artefatos fechados, na ordem exata abaixo, **antes** de qualquer linha de código de produção
existir.

## Referência Fixa: Projeto de Design no Stitch

- **Projeto**: `projects/10364006289818102992`
- **Nome**: DuoFinance
- **MCP**: `Stitch` (ferramentas `mcp__Stitch__*`)

Este é o projeto oficial e único de design/frontend do app. Nenhuma nova tela, design system ou
variante deve ser criada fora dele — se uma sessão futura não encontrar este ID aqui, ele deve
ser tratado como perdido/errado, nunca recriado do zero sem confirmar com o desenvolvedor.

## Regra de Ouro: Ordem Não Negociável

```
0. Stitch (projects/10364006289818102992)  (design system + telas — fonte de verdade visual)
1. docs/spec.md                             (especificação geral — decisões técnicas travadas)
2. docs/test-plan.md                        (TODOS os testes, unitários e E2E — fonte de verdade)
3. .claude/tasks/*                           (N pacotes de tarefa, cada um referenciando IDs de teste)
```

O Stitch é consultado antes de `docs/spec.md` ser escrito, porque a seção de paleta/design de
`spec.md` é uma transcrição do que já está definido no Stitch, não uma decisão tomada em
paralelo. Nunca pular a etapa 2 (`test-plan.md`) para "ganhar tempo" indo direto para tarefas.
Sem `test-plan.md` fechado, não existe tarefa de implementação — apenas a Task 00 (setup) e a
Task 01 (autoria dos testes) podem começar antes disso, e a Task 01 é exatamente quem
materializa o `test-plan.md` em código.

## Workflow

1. **Ler a especificação de origem** (PDF ou documento equivalente fornecido pelo
   desenvolvedor) e extrair: objetivo, módulos funcionais, requisitos de QA, restrições visuais.
2. **Conectar ao MCP do Stitch para definir o Frontend/Design** — este projeto usa o Stitch
   como fonte do design visual, **não** o `pwa-frontend` inventando UI do zero. Projeto oficial:
   **`projects/10364006289818102992`** ("DuoFinance"). Passos:
   - `mcp__Stitch__get_project` com `name: "projects/10364006289818102992"` para carregar o
     design system atual (`designTheme`/`designMd`) e o inventário de telas já geradas.
   - `mcp__Stitch__list_design_systems` (`projectId: "10364006289818102992"`) e
     `mcp__Stitch__list_screens` (mesmo `projectId`) para mapear o que já existe antes de gerar
     qualquer coisa nova — nunca recriar um design system ou tela que já foi definida no Stitch.
   - `mcp__Stitch__get_screen` para inspecionar o detalhe de uma tela específica quando for
     traduzi-la em componentes React/Tailwind numa tarefa de implementação.
   - Se um módulo do PDF ainda não tem tela no Stitch, gerar com
     `mcp__Stitch__generate_screen_from_text` (ou `generate_variants` para alternativas),
     **sempre** aplicando o design system existente do projeto (`apply_design_system`) — nunca
     um design system avulso/novo sem antes checar se `list_design_systems` já cobre o caso.
   - Qualquer decisão de design (cores, tipografia, espaçamento, componentes, elevação, tema
     claro/escuro) vem do `designMd` retornado pelo Stitch, não é inventada ad-hoc na hora de
     escrever `docs/spec.md` ou implementar em `pwa-frontend`.
3. **Resolver divergências técnicas explicitamente** — sempre que a especificação de origem for
   ambígua ou citar múltiplas opções (ex.: "Jest e Vitest", "Playwright ou Cypress"), a decisão
   final e sua justificativa vão em `docs/spec.md`, nunca ficam implícitas.
4. **Escrever `docs/spec.md`**: visão geral, stack tecnológica (com tabela de decisões e
   divergências), paleta de cores e design system **transcritos do Stitch** (seção 3, substitui
   qualquer paleta inferida diretamente do PDF quando houver conflito — o Stitch é mais
   detalhado e é a fonte de verdade visual), modelo de dados, regras de negócio centrais, mapa
   módulo→rota (cada rota referenciando o `screenInstance`/tela correspondente no Stitch),
   requisitos não funcionais.
5. **Escrever `docs/test-plan.md`**: catalogar TODOS os testes unitários (`UT-xx`) e E2E
   (`E2E-xx`) que cobrem cada módulo e regra de negócio de `spec.md`. Cada teste tem: ID,
   descrição, critério de aceite/viewport. Nenhuma lógica de negócio do spec pode ficar sem
   pelo menos um teste. Fechar com uma tabela "tarefa → testes que deve fazer passar".
6. **Quebrar em N tarefas** sob `.claude/tasks/NN-nome-curto/spec.md`:
   - Task 00: setup de projeto/infra (scaffold, PWA, schema, utilitários transversais).
   - Task 01: autoria de 100% da suíte de testes de `test-plan.md` (sempre a segunda tarefa,
     sempre antes de qualquer módulo de negócio).
   - Tasks seguintes: uma por módulo funcional (ou agrupamento coerente), na ordem de
     dependência real (ex.: Lançamentos Mensais antes de Compras Parceladas, porque parcelas
     injetam `MonthEntry`).
   - Última tarefa: polimento/hardening (revalida cobertura 80%+, revalida toda a suíte,
     revisão de PWA).
   - Cada `spec.md` de tarefa contém: objetivo, escopo (o que entra/o que não entra), IDs de
     teste de `test-plan.md` que deve satisfazer, arquivos prováveis a tocar.
7. **Manter `.claude/tasks/README.md`** como índice ordenado de todas as tarefas, com status
   (`pendente` / `em andamento` / `concluída`).
8. **Aprovação do desenvolvedor**: antes de qualquer tarefa começar a ser implementada, os
   quatro artefatos (spec, test-plan, design no Stitch, tarefas) devem ser revisados e
   aprovados pelo desenvolvedor. Sinalize isso claramente ao terminar o planejamento.

## Regras de Imutabilidade (aplicam-se depois desta skill terminar)

- `docs/test-plan.md` só é alterado por decisão explícita do desenvolvedor (via skill
  `brainstorming`), nunca por uma tarefa de implementação.
- `docs/spec.md` é aditivo por padrão; mudança em decisão já travada exige confirmação
  explícita.
- Tarefas individuais usam `task-planner` para se detalhar (development-plan.md) apenas quando
  chega a vez de implementá-las — não é necessário (nem desejável) gerar o development-plan
  detalhado das 8 tarefas de uma vez.

## Transição

Ao concluir esta skill, a próxima ação é sempre: escolher a próxima tarefa pendente em
`.claude/tasks/README.md` e invocar `task-planner` para detalhá-la, seguida de
`test-driven-development` para executá-la.
