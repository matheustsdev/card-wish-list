---
name: test-driven-development
description: Use ao implementar qualquer tarefa de .claude/tasks/ — antes de escrever código de implementação. Define como o TDD funciona neste projeto, onde os testes já existem e são imutáveis.
---

# Test-Driven Development (Financial Planning PWA)

## Diferença crítica frente ao TDD tradicional

Neste projeto, **os testes não nascem junto com a implementação**. Todo o catálogo de testes
(`docs/test-plan.md`) e o código de teste correspondente são escritos de uma vez, na
**Task 01 — Autoria da Suíte de Testes**, antes de qualquer módulo ser implementado. A partir
daí, os testes são **fonte de verdade travada**.

## A Lei de Ferro (versão deste projeto)

```
NENHUMA TAREFA DE IMPLEMENTAÇÃO PODE EDITAR ARQUIVOS EM tests/ OU e2e/ (SALVO NA TASK 01)
SÓ SE IMPLEMENTA CÓDIGO DE PRODUÇÃO PARA FAZER UM TESTE JÁ EXISTENTE PASSAR
```

Se um teste parece errado, incompleto ou impossível de satisfazer sem quebrar outra regra de
negócio de `docs/spec.md`: **pare**. Não edite o teste. Relate o conflito ao desenvolvedor com:
o ID do teste, o trecho relevante da spec, e por que parecem incompatíveis.

## Fluxo (Task 01 — autoria dos testes)

Só acontece uma vez, cobrindo 100% de `docs/test-plan.md`:
1. Para cada `UT-xx`, escrever o teste Vitest correspondente em `src/lib/calc/__tests__/`.
2. Para cada `E2E-xx`, escrever o teste Playwright correspondente em `e2e/`.
3. Todos os testes devem **falhar** ou usar `test.skip`/`it.todo` de forma explícita — não
   existe implementação ainda. Nenhum teste "verde por acidente" (ex.: `expect(true).toBe(true)`)
   é aceitável.
4. Rodar `npx vitest run` e `npx playwright test --list` para confirmar que a suíte inteira
   existe, está sintaticamente correta e referencia os IDs corretos (via `describe`/`test.info()`
   ou comentário `// UT-04` / `// E2E-11` acima de cada teste, para rastreabilidade).
5. Commit sugerido (não executado automaticamente): `test: author full test suite from test-plan.md`.
6. A partir daqui, `tests/` e `e2e/` ficam **congelados** para as tarefas seguintes.

## Fluxo (Task 02 em diante — implementação)

### 1. RED — Rodar o teste já existente
```bash
npx vitest run <arquivo> --testNamePattern="UT-04"
# ou
npx playwright test <arquivo> -g "E2E-11"
```
Confirme que falha pelo motivo certo (função/rota ainda não implementada), não por erro de
sintaxe no teste.

### 2. GREEN — Código mínimo
Implemente apenas o necessário para o(s) teste(s) daquela tarefa passarem (ver "testes que deve
fazer passar" em `docs/test-plan.md`, seção 3). Sem `any`. Toda lógica financeira em
`src/lib/calc/` (funções puras, sem acesso a IndexedDB/DOM).

### 3. Verificar GREEN
Rode o mesmo comando do passo 1 e confirme sucesso.

### 4. REFACTOR
Limpe nomes, remova duplicação — sem tocar em `tests/` ou `e2e/`.

## Padrões de Teste
- **Mocks**: apenas IndexedDB é mockado (via `fake-indexeddb`, injetado no ambiente de teste).
  Funções de `src/lib/calc/` não devem precisar de mock — são puras.
- **Isolamento**: cada teste independente; `beforeEach` limpa o banco fake.
- **Cobertura**: ≥ 80% em `src/lib/calc/**` (`npx vitest run --coverage`), conforme RN05.
- **Dinheiro**: todo valor em teste é um inteiro em centavos, nunca float de reais.

## Autonomia
Diferente de projetos que pausam a cada micro-passo, aqui a implementação de uma tarefa roda
autônoma do RED ao GREEN de todos os seus testes, um teste por vez, sem esperar aprovação
intermediária — a aprovação humana acontece na revisão final da tarefa (ver skill
`verification-before-completion`), não a cada linha.
