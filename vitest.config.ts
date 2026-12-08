import { defineConfig } from 'vitest/config';

// Vitest 5 não aceita mais a chave `test` dentro do vite.config.ts
// (a ampliação de tipos do UserConfig do Vite foi removida na v5):
// a configuração de teste vive neste arquivo próprio.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
