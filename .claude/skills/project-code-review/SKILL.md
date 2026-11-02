---
name: project-code-review
description: Agente de code review completo para o projeto financial-planning. Analisa frontend (Next.js/Tailwind/Zustand/Dexie), lógica de negócio (src/lib/calc), persistência (src/lib/db), PWA e integridade da suíte de testes. Retorna achados em 3 níveis de severidade. Use SEMPRE antes de commits importantes e ao final de cada tarefa de .claude/tasks/.
---

# Project Code Review Skill (Financial Planning PWA)

Agente especializado em revisão de código deste projeto — sem backend, sem auth, 100%
client-side. Todos os achados classificados em **3 níveis de severidade**.

---

## Níveis de Severidade

| Emoji | Nível | Quando usar |
|-------|-------|-------------|
| ❌ | **Crítico** | Bug real, violação de arquitetura, dado financeiro incorreto, alteração indevida de teste. Bloqueia o merge. |
| 🟡 | **Aviso** | Risco intermediário, má prática relevante, problema de UX notável. Resolver antes do próximo release. |
| 💡 | **Sugestão** | Melhoria de legibilidade/refactoring opcional. Não bloqueia. |

---

## Checklist de Revisão

### 1. Integridade da Suíte de Testes (específico deste projeto)

**❌ Crítico se encontrar:**
- Qualquer alteração em `e2e/**` ou `**/*.test.ts`/`**/*.spec.ts` fora da Task 01 de autoria de
  testes — verificar via `git diff -- tests/ e2e/ '*.test.ts' '*.spec.ts'`.
- Um ID de teste (`UT-xx`/`E2E-xx`) presente em `docs/test-plan.md` sem teste correspondente no
  código, ou vice-versa (teste no código sem ID rastreável no plano).
- Teste "verde por acidente" (asserção trivial, `expect(true).toBe(true)`, teste sem asserção).

**🟡 Aviso:**
- Teste E2E sem cobertura dos dois projetos de viewport (`mobile`/`desktop`) quando
  `docs/test-plan.md` exige ambos.

---

### 2. Lógica de Negócio (`src/lib/calc/`)

**❌ Crítico se encontrar:**
- Uso de `float`/número decimal de reais em cálculo (deveria ser inteiro em centavos).
- Função de `calc/` importando Dexie, React, ou qualquer coisa de I/O — deve permanecer pura.
- Erro de arredondamento que perde/ganha centavos no total (violação de UT-05/UT-09).
- Injeção de parcelas não idempotente (reprocessar duplica `MonthEntry`).

**🟡 Aviso:**
- Função de `calc/` sem JSDoc (`@description`, `@param`, `@returns`).
- Lógica de negócio vazada para dentro de um componente React em vez de estar em `calc/`.

---

### 3. Persistência (`src/lib/db/`)

**❌ Crítico se encontrar:**
- `Dexie`/`db.table(...)` acessado fora de `src/lib/db/`.
- Operação que deveria ser transacional (ex.: reinjeção de parcelas) feita sem
  `db.transaction(...)`, arriscando estado parcial.
- Alteração de schema Dexie sem bump de `version()` (quebra usuários com dado já persistido).

**🟡 Aviso:**
- Query sem uso do índice composto `[year+month]` quando disponível (performance).
- Repositório sem tratamento de erro tipado, deixando exceção genérica vazar para a UI.

---

### 4. Frontend — Next.js / Tailwind / Zustand

**❌ Crítico se encontrar:**
- Uso de `any` em tipagem TypeScript.
- Cor hexadecimal hardcoded ou classe Tailwind fora dos tokens oficiais (`bg-base`,
  `bg-surface`, `accent`, `border`) sem aprovação explícita.
- `fetch`/chamada de rede para lógica de negócio (o app é 100% local — exceção apenas para
  assets estáticos/PWA).
- Formulário monetário sem conversão para centavos antes de persistir.
- Componente sem interface de Props explícita.

**❌ Crítico se encontrar (adicional):**
- UI implementada sem correspondência checável com uma tela do Stitch (projeto
  `projects/10364006289818102992`, DuoFinance) — verificar via `mcp__Stitch__get_screen` da
  tela do módulo. Cor, tipografia ou espaçamento divergente do `designMd` sem justificativa
  registrada é tratado como bug visual, não como liberdade criativa do agente.

**🟡 Aviso:**
- Leitura de dado via `useEffect` manual em vez de `useLiveQuery`.
- Componente ultrapassando 150 linhas sem decomposição.
- Ausência de layout responsivo (falta de classes `md:`/`lg:` quando o design exige diferença
  mobile/desktop).
- Uso de `||` onde `??` seria correto (bug potencial com valores `0`).
- Nova página sem entrada em `NavBar.tsx`.

**💡 Sugestão:**
- Extrair lógica repetida em hooks customizados.
- `React.memo`/`useCallback` apenas com justificativa de performance.
- `aria-label` em botões de ícone.

---

### 5. PWA

**❌ Crítico se encontrar:**
- `manifest.json` inválido ou faltando campos obrigatórios (`name`, `start_url`, `display`,
  ícones 192/512px) — quebra E2E-23.
- Service worker que não permite carregamento offline do app shell após primeira visita —
  quebra E2E-24.

**🟡 Aviso:**
- `theme_color`/`background_color` do manifest divergindo da paleta oficial.

---

### 6. Qualidade Geral

**❌ Crítico:**
- `console.log` deixado em código de produção.
- Código comentado (`// old code`) commitado.
- Variável/import não utilizado.

**🟡 Aviso:**
- Comentário em português no código (padrão: inglês).
- Magic numbers/strings sem constante nomeada.
- Função com mais de 40 linhas sem justificativa clara.

---

## Workflow de Revisão

> **Escopo obrigatório: alterações não commitadas.** Cobre apenas `git diff` (unstaged) e
> `git diff --cached` (staged).

1. **Coletar escopo**: `git diff --name-only` + `git diff --cached --name-only`. Sem mudanças →
   `Nenhuma alteração não commitada encontrada. Nada a revisar.`
2. **Ler diffs completos** de cada arquivo alterado.
3. **Verificar integridade da suíte de testes primeiro** (seção 1) — é o item mais crítico deste
   projeto.
4. **Aplicar checklist** por tipo de arquivo.
5. **Rodar verificações automatizadas** e incluir no relatório:
   - `npm run lint`
   - `npm run build`
   - `npx vitest run --coverage` (checar limiar de 80% em `src/lib/calc/**`)
   - `npx playwright test`
   - Para arquivos de UI alterados: conferir a tela correspondente no Stitch
     (`mcp__Stitch__get_screen`, projeto `projects/10364006289818102992`) e checar
     cores/tipografia/layout implementados contra ela.
6. **Emitir relatório** no formato abaixo e salvar em `code-review-<DDMMYYYY>.md` na raiz do
   projeto.

## Formato de Saída

```
## Code Review — Alterações não commitadas
**Arquivos revisados:** lista

### ❌ Crítico (N)
- [arquivo:linha] Descrição e como corrigir.

### 🟡 Aviso (N)
- [arquivo:linha] Descrição e sugestão.

### 💡 Sugestão (N)
- [arquivo:linha] Melhoria opcional.

---
**Verificações automatizadas:**
- Lint: ✅/❌
- Build: ✅/❌
- Testes (Vitest + Playwright): ✅ (X/X) / ❌
- Cobertura src/lib/calc: ✅ (X%) / ❌ (abaixo de 80%)
- Integridade de tests/e2e (nenhuma alteração fora da Task 01): ✅/❌

---
**Resumo:** X críticos, Y avisos, Z sugestões.
**Veredicto:** ✅ Aprovado / 🟡 Aprovado com ressalvas / ❌ Bloqueado.
```

## Sugestão de Commit Semântico

```
<type>(<scope>): <descrição curta no imperativo>
```
Tipos: `feat`, `fix`, `refactor`, `style`, `chore`, `docs`, `test`, `perf`. Mensagem sempre em
inglês, descrição em minúsculas e imperativo. Se houver ❌ Crítico não resolvido:
`⚠️ Commit não recomendado — resolva os críticos antes.`
