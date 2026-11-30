import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    passWithNoTests: true,
    coverage: {
      include: ['src/lib/**', 'server/**'],
      // Só rodam no navegador (hook React, contexto e desenho em canvas) e são cobertos pelos E2E (aprovado em 30/11/2026).
      exclude: ['src/lib/dados/acoes.ts', 'src/lib/dados/contexto.tsx', 'src/lib/exportar/desenhar.ts', '**/__tests__/**'],
      thresholds: { 'src/lib/**': { lines: 80 } },
    },
    projects: [
      // UT-xx: regras, servidor e banco (PGlite), em Node.
      { test: { name: 'unidade', environment: 'node', include: ['src/lib/**/*.test.ts', 'server/**/*.test.ts'] } },
      // CT-xx: exibição de elementos em tela, com a aplicação inteira renderizada no jsdom.
      { test: { name: 'tela', environment: 'jsdom', include: ['src/**/*.test.tsx'], setupFiles: ['src/test/setup.ts'] } },
    ],
  },
})
