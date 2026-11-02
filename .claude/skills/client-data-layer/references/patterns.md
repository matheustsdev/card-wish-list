# Padrões de Código — client-data-layer

## Schema Dexie versionado

```ts
// src/lib/db/schema.ts
import Dexie, { type Table } from 'dexie';
import type { MonthEntry, CardPurchase, Settings } from './types';

export class FinancialDB extends Dexie {
  monthEntries!: Table<MonthEntry, string>;
  cardPurchases!: Table<CardPurchase, string>;
  settings!: Table<Settings, string>;

  constructor() {
    super('financial-planning');
    this.version(1).stores({
      monthEntries: 'id, [year+month], sourcePurchaseId',
      cardPurchases: 'id',
      settings: 'key',
    });
  }
}

export const db = new FinancialDB();
```

## Função pura de cálculo (equalização)

```ts
// src/lib/calc/equalization.ts

/**
 * @description Calcula a transferência necessária para igualar o saldo líquido de dois responsáveis.
 * @param netA Saldo líquido de A, em centavos.
 * @param netB Saldo líquido de B, em centavos.
 * @returns Direção e valor da transferência, em centavos.
 */
export function calculateEqualization(
  netA: number,
  netB: number
): { from: 'A' | 'B' | null; to: 'A' | 'B' | null; transferValue: number } {
  const diff = netA - netB;

  if (diff === 0) return { from: null, to: null, transferValue: 0 };

  const transferValue = Math.round(Math.abs(diff) / 2);

  return diff > 0
    ? { from: 'A', to: 'B', transferValue }
    : { from: 'B', to: 'A', transferValue };
}
```

## Repositório (orquestra calc + Dexie)

```ts
// src/lib/db/repositories/cardPurchaseRepository.ts
import { db } from '../schema';
import { generateInstallmentEntries } from '@/lib/calc/installments';
import type { CardPurchase } from '../types';

/** Cria ou atualiza uma compra parcelada e reinjeta suas parcelas de forma idempotente. */
export async function upsertCardPurchase(purchase: CardPurchase): Promise<void> {
  await db.transaction('rw', db.cardPurchases, db.monthEntries, async () => {
    await db.cardPurchases.put(purchase);

    await db.monthEntries.where('sourcePurchaseId').equals(purchase.id).delete();

    const entries = generateInstallmentEntries(purchase);
    await db.monthEntries.bulkAdd(entries);
  });
}
```

## Injeção de parcelas (função pura testada por UT-08 a UT-13)

```ts
// src/lib/calc/installments.ts
import type { CardPurchase, MonthEntry } from '@/lib/db/types';

/** @description Distribui o valor total de uma compra em N MonthEntry, uma por mês, do mês inicial ao final inclusive. */
export function generateInstallmentEntries(purchase: CardPurchase): MonthEntry[] {
  const months = enumerateMonths(purchase.startYear, purchase.startMonth, purchase.endYear, purchase.endMonth);
  const base = Math.floor(purchase.totalValue / purchase.installments);
  const remainder = purchase.totalValue - base * purchase.installments;

  return months.map((m, index) => ({
    id: `${purchase.id}-${index}`,
    year: m.year,
    month: m.month,
    type: 'cost',
    frequency: 'fixed',
    responsible: purchase.responsible,
    description: purchase.description,
    value: index === months.length - 1 ? base + remainder : base,
    sourcePurchaseId: purchase.id,
  }));
}
```
