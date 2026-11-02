---
name: systematic-debugging
description: Use ao encontrar qualquer bug, teste falhando ou comportamento inesperado, antes de propor correções.
---

# Systematic Debugging (Financial Planning PWA)

## Overview

Correções aleatórias desperdiçam tempo. SEMPRE encontre a causa raiz antes de tentar corrigir.
Nunca proponha um fix sem completar os passos 1–3.

## O Processo

### 1. Investigação (Causa Raiz)

**Identifique a camada com defeito:**
- **`src/lib/calc/`**: a lógica financeira está errada? Arredondamento? Sinal invertido na
  equalização? Off-by-one na enumeração de meses do parcelamento?
- **`src/lib/db/`**: a query Dexie está errada? Índice composto (`[year+month]`) mal usado?
  Transação não envolvendo todas as tabelas necessárias (risco de estado parcial)?
- **Componente/hook (`src/components/`, `src/app/`)**: `useLiveQuery` não reagindo? Estado
  Zustand desatualizado? Formulário enviando valor em reais em vez de centavos? Antes de assumir
  que um comportamento visual é bug, confira a tela de referência no Stitch
  (`mcp__Stitch__get_screen`, projeto `projects/10364006289818102992`) — pode ser design
  intencional mal interpretado.
- **PWA (`public/manifest.json`, service worker)**: falha de instalabilidade ou cache offline?

**Ações concretas:**
- Ler o stack trace completo e identificar arquivo/linha exatos.
- Rodar o teste isoladamente: `npx vitest run <arquivo> -t "<nome do teste>"` ou
  `npx playwright test <arquivo> -g "<nome>"`.
- Para bugs de dado, inspecionar o IndexedDB real via DevTools (Application → IndexedDB) ou
  logar o estado do `fake-indexeddb` em teste.
- Adicionar `console.log` temporário nas fronteiras entre camadas (entrada/saída de
  `calc/`, antes/depois da transação Dexie) para rastrear onde o valor diverge do esperado.

### 2. Análise de Padrão
- Compare com uma função/componente **funcionando** e similar (ex.: comparar
  `generateInstallmentEntries` com `calculateEqualization` se ambas compartilham um utilitário
  de data quebrado).
- Verifique se o bug está no utilitário compartilhado (`src/lib/calc/currency.ts`,
  utilitário de mês/ano) — bugs em utilitário transversal afetam múltiplos módulos ao mesmo
  tempo, é um sinal forte.

### 3. Hipótese
Declare a teoria explicitamente antes de escrever qualquer código:
> "A equalização retorna direção errada porque `netA - netB` foi invertido na comparação."
> "As parcelas vazam para um mês extra porque `enumerateMonths` inclui o mês seguinte ao final
> por um erro de `<=` vs `<`."

Se não conseguir formular uma hipótese clara, volte ao passo 1 — falta informação.

### 4. Correção (respeitando o TDD do projeto)
- **Não edite o teste que está falhando** — ele é a fonte de verdade (ver
  `test-driven-development`). Se o teste realmente estiver errado, isso é uma decisão do
  desenvolvedor, não do agente.
- **Fix mínimo**: corrija apenas a causa raiz, sem refatorar código ao redor.
- **Verifique**: rode o teste específico e confirme GREEN.
- **Guarda de build**: `npm run build` para garantir que nenhum erro de tipo foi introduzido.

## Referência Rápida de Arquitetura
- **Lógica financeira**: `src/lib/calc/`
- **Persistência**: `src/lib/db/schema.ts` + `src/lib/db/repositories/`
- **UI/Hooks**: `src/components/` + `src/app/` + `src/store/`
- **PWA**: `public/manifest.json` + service worker
- **Design de referência**: Stitch, `projects/10364006289818102992` (DuoFinance)

## Pare e Repense
Se você aplicou 3 correções diferentes e nenhuma fez o teste passar, o problema provavelmente é
arquitetural (camada errada, contrato de tipo errado, regra de negócio mal entendida em
`docs/spec.md`). Pare, reverta suas mudanças e discuta com o desenvolvedor antes de continuar.
