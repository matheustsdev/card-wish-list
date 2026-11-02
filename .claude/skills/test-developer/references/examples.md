# Exemplos de Implementação — test-developer

## Teste unitário (Vitest) — UT-04

```ts
// src/lib/calc/__tests__/equalization.test.ts
import { describe, it, expect } from 'vitest';
import { calculateEqualization } from '../equalization';

describe('Cálculo de transferência de equalização 50/50', () => {
  // UT-04 — transferência correta com entradas/saídas assimétricas entre A e B
  it('calcula a transferência que iguala o saldo líquido final entre os dois responsáveis', () => {
    const netA = 500_000; // R$ 5.000,00 em centavos
    const netB = 300_000; // R$ 3.000,00 em centavos

    const result = calculateEqualization(netA, netB);

    // A deve transferir a diferença dividida por 2 para B
    expect(result.transferValue).toBe(100_000); // R$ 1.000,00
    expect(result.from).toBe('A');
    expect(result.to).toBe('B');
  });
});
```

## Setup do fake-indexeddb (Vitest)

```ts
// vitest.setup.ts
import 'fake-indexeddb/auto';
```

```ts
// vitest.config.ts (trecho)
export default defineConfig({
  test: {
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      include: ['src/lib/calc/**'],
      thresholds: { lines: 80, functions: 80 },
    },
  },
});
```

## Teste E2E multi-viewport (Playwright) — E2E-11

```ts
// e2e/lancamentos.spec.ts
import { test, expect } from '@playwright/test';

// E2E-11 — adicionar entrada de renda fixa atualiza totais imediatamente
test('adicionar renda fixa atualiza "Entradas Fixas" e o resumo do mês', async ({ page }) => {
  await page.goto('/mes/2026/9');
  await page.evaluate(() => indexedDB.deleteDatabase('financial-planning'));
  await page.reload();

  await page.getByRole('button', { name: /adicionar entrada fixa/i }).click();
  await page.getByLabel('Descrição').fill('Salário');
  await page.getByLabel('Valor').fill('5000,00');
  await page.getByRole('button', { name: /salvar/i }).click();

  await expect(page.getByTestId('total-entradas-fixas')).toHaveText('R$ 5.000,00');
});
```

```ts
// playwright.config.ts (trecho)
import { devices, defineConfig } from '@playwright/test';

export default defineConfig({
  projects: [
    { name: 'mobile', use: { ...devices['iPhone 12'] } },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
});
```
