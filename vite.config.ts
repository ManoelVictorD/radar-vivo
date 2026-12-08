import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages do projeto: https://manoelvictord.github.io/radar-vivo/
export default defineConfig({
  base: '/radar-vivo/',
  plugins: [react()],
  build: {
    // Piso real do app: React + ECharts (só Line/Radar) + Three.js
    // (lazy). 800 kB é o teto documentado — acima disso, o aviso volta.
    chunkSizeWarningLimit: 800,
  },
  // Configuração de teste: ver vitest.config.ts (o Vitest 5 não aceita
  // mais a chave `test` dentro do vite.config.ts).
});
