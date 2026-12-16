import { defineConfig } from 'vitest/config';

// Vitest 5 não aceita mais a chave `test` dentro do vite.config.ts
// (a ampliação de tipos do UserConfig do Vite foi removida na v5):
// a configuração de teste vive neste arquivo próprio.
export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reportOnFailure: true,
      reporter: ['text-summary'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', '**/*.test.*', '**/__tests__/**'],
      // Elevação onda 7 (16/12/2026): thresholds ratchet no piso medido
      // (statements/branches/functions/lines); meta >=90/85/90/90.
      thresholds: { statements: 48, branches: 58, functions: 44, lines: 47 },
    },
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
