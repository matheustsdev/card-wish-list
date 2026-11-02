# Arquitetura de Referência — pwa-frontend

## Estrutura de Pastas

```
src/
  app/
    layout.tsx              # aplica classe de tema no <html>, injeta script anti-flash
    page.tsx                # Dashboard (Módulo 2)
    mes/[ano]/[mes]/page.tsx  # Lançamentos Mensais (Módulo 3)
    cartoes/page.tsx        # Compras Parceladas (Módulo 4)
    projecoes/page.tsx      # Projeções de Caixa (Módulo 5)
  components/
    ui/                     # Button, Card, Modal, Input, Select, Spinner, Toast
    layout/                 # NavBar, ThemeToggle, PageContainer
    dashboard/               # MonthCard, AnnualChart
    lancamentos/             # EntryForm, EntryList, EqualizationCard
    cartoes/                  # CardPurchaseTable, CardPurchaseForm
    projecoes/                # ProjectionChart
  lib/
    calc/                    # funções puras (equalization.ts, installments.ts, projection.ts, currency.ts)
    db/
      schema.ts              # definição Dexie
      repositories/          # funções de leitura/escrita por entidade
  store/
    theme.ts                 # Zustand: tema atual
    selectedMonth.ts          # Zustand: ano/mês selecionado no dashboard
public/
  manifest.json
  sw.js / service-worker gerado via next-pwa
```

## tailwind.config.ts (tokens)

```ts
import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        base: 'var(--bg-base)',
        surface: 'var(--bg-surface)',
        accent: 'var(--accent)',
        border: 'var(--border)',
      },
    },
  },
} satisfies Config;
```

```css
/* src/app/globals.css */
:root {
  --bg-base: #ffffff;
  --bg-surface: #ffffff;
  --accent: #fca311;
  --border: #e5e5e5;
}
.dark {
  --bg-base: #000000;
  --bg-surface: #14213d;
  --accent: #fca311;
  --border: #e5e5e5;
}
```

## Script anti-flash de tema (no `<head>` de `layout.tsx`)

```tsx
<script
  dangerouslySetInnerHTML={{
    __html: `
      (function() {
        var stored = localStorage.getItem('theme');
        var theme = stored || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        document.documentElement.classList.toggle('dark', theme === 'dark');
      })();
    `,
  }}
/>
```

Este script cobre E2E-02, E2E-03 e E2E-04 de `docs/test-plan.md`.

## manifest.json (referência mínima para E2E-23)

```json
{
  "name": "Planejamento Financeiro",
  "short_name": "Finanças",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#000000",
  "theme_color": "#14213D",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```
